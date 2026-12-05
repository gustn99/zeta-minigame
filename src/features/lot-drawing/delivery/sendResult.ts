const COMPOSER = '[data-testid="composer-input-box"]';
const INPUT = `${COMPOSER} textarea[name="message"]`;
const SEND = `${COMPOSER} [data-testid="chat-send-button"]`;
const LOG = '[role="log"][aria-label="Chat messages"]';

export type DeliveryResult =
  | { status: 'sent' }
  | { status: 'room-changed' }
  | { status: 'unconfirmed'; restored: boolean };

type DeliveryOptions = {
  text: string;
  roomId: string;
  getCurrentRoom: (signal: AbortSignal) => Promise<string | null>;
  signal: AbortSignal;
};

function writable(input: HTMLTextAreaElement | null): input is HTMLTextAreaElement {
  return !!input?.isConnected && !input.disabled && !input.readOnly;
}

function enabled(button: HTMLButtonElement | null): button is HTMLButtonElement {
  return !!button?.isConnected && !button.disabled && button.getAttribute('aria-disabled') !== 'true';
}

function writeDraft(input: HTMLTextAreaElement, text: string) {
  // 네이티브 setter와 입력 이벤트로 제타의 React 초안도 함께 갱신한다.
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
  setter.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function normalizeBody(text: string): string {
  return text.replace(/^\s*@:\s*/, '').replace(/\s+/g, ' ').trim();
}

function readMessages(): Map<string, string[]> {
  const messages = new Map<string, string[]>();

  for (const item of document.querySelectorAll<HTMLElement>(`${LOG} [data-index][data-key]`)) {
    const bodies = Array.from(item.querySelectorAll<HTMLElement>('.message-context-menu-trigger .chat'))
      .filter(body => !body.closest('.swiper-slide:not(.swiper-slide-active), [aria-hidden="true"]'))
      .map(body => normalizeBody(body.innerText));
    messages.set(item.dataset.key!, bodies);
  }

  return messages;
}

function hasReceipt(text: string, before: Map<string, string[]>): boolean {
  const expected = normalizeBody(text);
  return Array.from(readMessages()).some(([key, bodies]) => bodies.some(body => body === expected && !before.get(key)?.includes(body)));
}

function nextFrame(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const frame = requestAnimationFrame(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    });
    function cancel() {
      cancelAnimationFrame(frame);
      reject(signal.reason);
    }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

export async function sendResult({ text, roomId, getCurrentRoom, signal }: DeliveryOptions): Promise<DeliveryResult> {
  signal.throwIfAborted();
  let wroteDraft = false;
  let before: Map<string, string[]> | null = null;

  function clearOwnDraft() {
    const input = document.querySelector<HTMLTextAreaElement>(INPUT);
    if (wroteDraft && input?.isConnected && input.value === text) writeDraft(input, '');
  }

  async function restore(): Promise<DeliveryResult> {
    const currentRoom = await getCurrentRoom(signal);
    signal.throwIfAborted();
    if (currentRoom !== roomId) {
      clearOwnDraft();
      return currentRoom ? { status: 'room-changed' } : { status: 'unconfirmed', restored: false };
    }

    if (before && hasReceipt(text, before)) {
      clearOwnDraft();
      return { status: 'sent' };
    }

    const input = document.querySelector<HTMLTextAreaElement>(INPUT);
    if (!writable(input) || (input.value !== '' && input.value !== text)) return { status: 'unconfirmed', restored: false };

    wroteDraft = true;
    writeDraft(input, text);
    return { status: 'unconfirmed', restored: true };
  }

  signal.addEventListener('abort', clearOwnDraft, { once: true });

  try {
    const currentRoom = await getCurrentRoom(signal);
    signal.throwIfAborted();
    if (currentRoom !== roomId) return currentRoom ? { status: 'room-changed' } : { status: 'unconfirmed', restored: false };

    const input = document.querySelector<HTMLTextAreaElement>(INPUT);
    if (!writable(input) || input.value !== '') return await restore();

    // 채팅으로 복귀한 사용자가 직접 전송해도 같은 결과를 다시 복구하지 않는다.
    before = readMessages();
    wroteDraft = true;
    writeDraft(input, text);
    await nextFrame(signal);

    // 초안 반영을 기다린 뒤 다시 확인해 다른 방으로 결과를 보내지 않는다.
    const sendingRoom = await getCurrentRoom(signal);
    signal.throwIfAborted();
    if (sendingRoom !== roomId) {
      clearOwnDraft();
      return sendingRoom ? { status: 'room-changed' } : { status: 'unconfirmed', restored: false };
    }

    const button = document.querySelector<HTMLButtonElement>(SEND);
    if (document.querySelector(INPUT) !== input || !writable(input)) return await restore();
    if (input.value !== text && input.value !== '') return await restore();
    if (input.value === text && !enabled(button)) return await restore();

    if (input.value === text && enabled(button)) button.click();
    signal.throwIfAborted();

    // @: 결과는 사용자 말풍선이 아닌 나레이션으로 표시된다. 전송 직후 한 번만 확인한다.
    if (hasReceipt(text, before)) {
      clearOwnDraft();
      return { status: 'sent' };
    }

    return await restore();
  } catch (error) {
    if (signal.aborted) throw error;
    return await restore().catch((): DeliveryResult => ({ status: 'unconfirmed', restored: false }));
  } finally {
    signal.removeEventListener('abort', clearOwnDraft);
  }
}
