import { generateConfiguration } from './generateConfiguration';
import type { GenerationResult } from './configuration';
import { generationConnectionName } from './requestConfiguration';

export function serveGeneration(port: chrome.runtime.Port) {
  if (port.name !== generationConnectionName) return;

  const sender = port.sender;
  if (sender?.id !== chrome.runtime.id || !sender.url?.startsWith('https://frame.pingpong.ai/v1/')) {
    port.disconnect();
    return;
  }

  const request = new AbortController();
  let started = false;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function dispose() {
    clearTimeout(timeout);
    request.abort();
    port.onMessage.removeListener(receive);
    port.onDisconnect.removeListener(dispose);
  }

  function respond(result: GenerationResult) {
    if (request.signal.aborted) return;

    try {
      port.postMessage(result);
    } catch {
      dispose();
    }
  }

  async function receive(value: unknown) {
    if (started) return;
    started = true;

    if (!value || typeof value !== 'object' || !('conversation' in value)
      || typeof value.conversation !== 'string' || !value.conversation.trim()) {
      respond({ ok: false, reason: 'invalid-configuration' });
      return;
    }

    // Chrome의 장시간 fetch 수명 제한 전에 실패를 안내하고 연결을 정리한다.
    timeout = setTimeout(() => {
      respond({ ok: false, reason: 'generation-timeout' });
      dispose();
    }, 25000);

    try {
      const result = await generateConfiguration(value.conversation, request.signal);
      respond(result);
    } catch {
      respond({ ok: false, reason: 'api-unavailable', diagnostic: { stage: 'background' } });
    } finally {
      clearTimeout(timeout);
    }
  }

  port.onMessage.addListener(receive);
  port.onDisconnect.addListener(dispose);
}
