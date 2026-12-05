import { validateConfiguration, type GenerationFailure, type GenerationResult } from './configuration';

export const generationConnectionName = 'zeta-minigames:generate-drawing';

const failures: readonly GenerationFailure[] = ['no-context', 'invalid-configuration', 'key-missing', 'key-invalid',
  'api-forbidden', 'api-limited', 'api-unavailable', 'generation-timeout'];

export function requestConfiguration(conversation: string, signal: AbortSignal): Promise<GenerationResult> {
  signal.throwIfAborted();

  return new Promise((resolve, reject) => {
    const port = chrome.runtime.connect({ name: generationConnectionName });
    const timeout = setTimeout(() => finish({ ok: false, reason: 'generation-timeout' }), 30000);

    function dispose() {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      port.onMessage.removeListener(receive);
      port.onDisconnect.removeListener(disconnect);
      port.disconnect();
    }

    function finish(result: GenerationResult) {
      dispose();
      resolve(result);
    }

    function abort() {
      dispose();
      reject(signal.reason);
    }

    function disconnect() {
      // lastError를 소비해 Chrome이 연결 오류 원문을 콘솔에 별도로 남기지 않게 한다.
      void chrome.runtime.lastError;
      finish({ ok: false, reason: 'api-unavailable' });
    }

    function receive(value: unknown) {
      if (value && typeof value === 'object' && 'ok' in value) {
        if (value.ok === true && 'game' in value) {
          finish(validateConfiguration(value.game));
          return;
        }

        if (value.ok === false && 'reason' in value && failures.includes(value.reason as GenerationFailure)) {
          finish({ ok: false, reason: value.reason as GenerationFailure });
          return;
        }
      }

      finish({ ok: false, reason: 'invalid-configuration' });
    }

    signal.addEventListener('abort', abort, { once: true });
    port.onMessage.addListener(receive);
    port.onDisconnect.addListener(disconnect);

    try {
      port.postMessage({ conversation });
    } catch {
      finish({ ok: false, reason: 'api-unavailable' });
    }
  });
}
