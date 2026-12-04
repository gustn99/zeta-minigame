type Area = { left: number; top: number; width: number; height: number };

export type ComposerSnapshot = { text: string; available: boolean; bounds: Area; viewport: Area };

type ComposerEvents = {
  onChange: (snapshot: ComposerSnapshot | null) => void;
  onKeyDown: (event: KeyboardEvent) => boolean;
  onSend: (text: string) => boolean;
  isCommand: (text: string) => boolean;
  commandColor: string;
};

const CONTAINER = '[data-testid="composer-input-box"]';
const INPUT = 'textarea[name="message"]';

export function connectComposer({ onChange, onKeyDown, onSend, isCommand, commandColor }: ComposerEvents) {
  const events = new AbortController();

  let container: HTMLElement | null = null;
  let input: HTMLTextAreaElement | null = null;
  let frame = 0;
  let composing = false;
  let heldEnter = false;
  let consumedDraft = false;
  let highlight: { value: string; priority: string; applied: string } | null = null;

  function restoreColor() {
    if (!input || !highlight) return;

    const { value, priority } = highlight;
    highlight = null;

    if (value) input.style.setProperty('color', value, priority);
    else input.style.removeProperty('color');
  }

  function updateColor() {
    if (!input || !commandColor || !isCommand(input.value)) {
      restoreColor();
      return;
    }

    highlight ??= {
      value: input.style.getPropertyValue('color'),
      priority: input.style.getPropertyPriority('color'),
      applied: '',
    };

    // 브라우저가 정규화한 값을 비교해 스타일 감지와 갱신이 순환하지 않게 한다.
    if (!highlight.applied || input.style.getPropertyValue('color') !== highlight.applied) {
      input.style.setProperty('color', commandColor, 'important');
      highlight.applied = input.style.getPropertyValue('color');
    }
  }

  function notify() {
    updateColor();
    onChange(read());
  }

  function read(): ComposerSnapshot | null {
    if (!input?.isConnected || !container?.isConnected) return null;

    const rect = container.getBoundingClientRect();
    const viewport = window.visualViewport;

    return {
      text: input.value,
      available: !input.disabled && !input.readOnly && input.getClientRects().length > 0,
      bounds: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      viewport: {
        left: viewport?.offsetLeft ?? 0,
        top: viewport?.offsetTop ?? 0,
        width: viewport?.width ?? window.innerWidth,
        height: viewport?.height ?? window.innerHeight,
      },
    };
  }

  function schedule() {
    if (frame) return;

    frame = requestAnimationFrame(() => {
      frame = 0;
      notify();
    });
  }

  const resize = new ResizeObserver(schedule);
  const appearance = new MutationObserver(schedule);

  function findInput() {
    if (input?.isConnected) return;

    resize.disconnect();
    appearance.disconnect();
    restoreColor();
    container = document.querySelector<HTMLElement>(CONTAINER);
    input = container?.querySelector<HTMLTextAreaElement>(INPUT) ?? null;
    composing = false;
    heldEnter = false;

    if (container && input) {
      resize.observe(container);
      resize.observe(input);
      appearance.observe(container, {
        attributes: true, subtree: true, attributeFilter: ['disabled', 'readonly', 'hidden', 'class', 'style'],
      });
    }
  }

  function consumeDraft(): boolean {
    if (!input?.isConnected || input.disabled || input.readOnly || !input.value.startsWith('/')) return false;

    consumedDraft = true;

    // React의 입력 추적값을 먼저 바꾸지 않고 네이티브 setter와 입력 이벤트로 초안을 비운다.
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    setter.call(input, '');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();

    return true;
  }

  const capture = { signal: events.signal, capture: true };

  document.addEventListener('input', event => {
    if (event.target !== input) return;

    if (input?.value) consumedDraft = false;

    notify();
  }, capture);

  document.addEventListener('compositionstart', event => {
    if (event.target !== input) return;

    composing = true;
    heldEnter = false;
  }, capture);

  document.addEventListener('compositionend', event => {
    if (event.target !== input) return;

    composing = false;
    notify();
  }, capture);

  document.addEventListener('focusout', event => {
    if (event.target !== input) return;

    composing = false;
    heldEnter = false;
  }, capture);

  document.addEventListener('keydown', event => {
    if (event.target !== input || composing || event.isComposing || event.keyCode === 229) return;
    if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;

    const repeatedEnter = event.key === 'Enter' && (heldEnter || (consumedDraft && !input?.value));
    const handled = repeatedEnter || onKeyDown(event)
      || (event.key === 'Enter' && onSend(input?.value ?? ''));

    if (!handled) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Enter') heldEnter = true;
  }, capture);

  document.addEventListener('keyup', event => {
    if (event.key === 'Enter') heldEnter = false;
  }, capture);

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element) || !input || input.disabled || input.readOnly) return;

    const button = event.target.closest<HTMLButtonElement>('[data-testid="chat-send-button"]');
    if (!button || button.disabled || !container?.contains(button)) return;

    const duplicate = consumedDraft && !input.value;
    if (!duplicate && !onSend(input.value)) return;

    event.preventDefault();
    event.stopImmediatePropagation();
  }, capture);

  const passive = { ...capture, passive: true };
  window.addEventListener('scroll', schedule, passive);
  window.addEventListener('resize', schedule, passive);
  window.visualViewport?.addEventListener('scroll', schedule, passive);
  window.visualViewport?.addEventListener('resize', schedule, passive);

  const discovery = new MutationObserver(() => {
    findInput();
    schedule();
  });
  discovery.observe(document.body, { childList: true, subtree: true });

  findInput();
  notify();

  function dispose() {
    events.abort();
    discovery.disconnect();
    appearance.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    restoreColor();
  }

  return { consumeDraft, dispose };
}
