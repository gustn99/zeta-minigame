import { selectRecentContext, type ConversationEntry, type ConversationResult } from './conversation';

const LOG = '[role="log"][aria-label="Chat messages"]';
const ITEMS = '[data-index][data-key]';
const PANELS = '.message-context-menu-trigger';
const MESSAGE = '[id^="message-"]';
const NON_MESSAGES = new Set([
  'first-guide', 'intro-carousel', 'intro-info', 'intro-skipped',
  'player-character-divider', 'player-character-select',
]);
const LATEST_TIMEOUT_MS = 8000;

type LatestState = 'ready' | 'unavailable' | 'latest-timeout';

export async function readLatestConversation(signal: AbortSignal): Promise<ConversationResult> {
  signal.throwIfAborted();

  const log = document.querySelector<HTMLElement>(LOG);
  if (!log) return { ok: false, reason: 'unavailable' };

  const latest = await waitForLatest(log, signal);
  signal.throwIfAborted();

  if (latest !== 'ready') return { ok: false, reason: latest };
  if (!log.isConnected) return { ok: false, reason: 'unavailable' };

  const entries = readEntries(log);
  if (!entries) return { ok: false, reason: 'unreadable' };

  const context = selectRecentContext(entries);
  if (!context.bubbleCount) return { ok: false, reason: 'empty' };

  return { ok: true, context };
}

function waitForLatest(log: HTMLElement, signal: AbortSignal): Promise<LatestState> {
  return new Promise((resolve, reject) => {
    let frame = 0;
    let previous: string | null = null;
    let finished = false;
    const clicked = new WeakSet<HTMLButtonElement>();

    function cleanup() {
      finished = true;
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
    }

    function cancel() {
      cleanup();
      reject(signal.reason);
    }

    function finish(state: LatestState) {
      cleanup();
      resolve(state);
    }

    function schedule() {
      if (!finished) frame = requestAnimationFrame(check);
    }

    function check() {
      if (!log.isConnected) {
        finish('unavailable');
        return;
      }

      const jump = document.querySelector<HTMLButtonElement>('[data-testid="chat-jump-to-latest"]');
      const scroll = document.querySelector<HTMLButtonElement>('[data-testid="chat-scroll-to-bottom"]');
      const control = jump ?? scroll;

      if (control && !control.disabled && !clicked.has(control)) {
        clicked.add(control);
        control.click();
      }

      if (finished) return;

      // 제타의 역방향 목록은 최신 위치가 0이고 과거 위치는 음수다.
      if (!jump && Math.abs(log.scrollTop) > 1) log.scrollTo({ top: 0, behavior: 'instant' });

      const signature = !jump && !scroll && Math.abs(log.scrollTop) <= 1 ? latestSignature(log) : null;

      if (signature !== null && signature === previous) {
        finish('ready');
        return;
      }

      previous = signature;
      schedule();
    }

    const timeout = setTimeout(() => finish('latest-timeout'), LATEST_TIMEOUT_MS);

    signal.addEventListener('abort', cancel, { once: true });
    schedule();
  });
}

function latestSignature(log: HTMLElement): string | null {
  const items = renderedItems(log);
  const last = items.at(-1);
  const surface = last?.parentElement;

  if (!last || !surface) return null;

  const streaming = Array.from(log.querySelectorAll<HTMLElement>('[data-streaming-reply]'));
  if (streaming.some(isActiveContent)) return null;

  // 답변 후보는 message ID 없이 렌더링되므로 활성 본문도 준비 여부의 근거로 사용한다.
  const hasBody = activePanels(last).some(panel => panel.querySelector<HTMLElement>('.chat')?.innerText.trim());
  if (!last.querySelector(MESSAGE) && !hasBody && !NON_MESSAGES.has(last.dataset.key ?? '')) return null;

  const lastBounds = last.getBoundingClientRect();
  const surfaceBounds = surface.getBoundingClientRect();

  // DOM에 남은 과거 항목을 최신으로 오인하지 않도록 전체 가상 영역의 끝과 대조한다.
  if (lastBounds.height <= 0 || Math.abs(lastBounds.bottom - surfaceBounds.bottom) > 4) return null;

  return `${surfaceBounds.height}:${log.scrollHeight}:`
    + items.map(item => {
      const text = activePanels(item).map(panel => panel.querySelector<HTMLElement>('.chat')?.innerText ?? '').join('\n');

      return `${item.dataset.index}:${item.dataset.key}:${text}`;
    }).join('\n');
}

function isActiveContent(element: HTMLElement): boolean {
  if (!element.getClientRects().length || element.closest('[aria-hidden="true"], [inert]')) return false;

  // Swiper는 화면 밖의 이전 후보와 생성 화면도 DOM에 유지한다.
  if (element.closest('.swiper-slide:not(.swiper-slide-active)')) return false;

  const { visibility } = getComputedStyle(element);

  return visibility !== 'hidden' && visibility !== 'collapse';
}

function activePanels(item: HTMLElement): HTMLElement[] {
  return Array.from(item.querySelectorAll<HTMLElement>(PANELS)).filter(isActiveContent);
}

function renderedItems(log: HTMLElement): HTMLElement[] {
  return Array.from(log.querySelectorAll<HTMLElement>(ITEMS))
    .filter(item => item.closest(LOG) === log)
    .sort((left, right) => Number(left.dataset.index) - Number(right.dataset.index));
}

function readEntries(log: HTMLElement): ConversationEntry[] | null {
  const entries: ConversationEntry[] = [];
  const items = renderedItems(log);
  const intro = items.find(item => item.dataset.index === '0')?.dataset.key;
  const seen = new Set<string>();

  for (const item of items) {
    const key = item.dataset.key ?? '';
    if (seen.has(key) || NON_MESSAGES.has(key)) continue;

    seen.add(key);

    // 전체 도입 표시 뒤 첫 메시지는 도입 본문이다. 과거 페이지의 first-guide와는 구분한다.
    if (item.dataset.index === '1' && (intro === 'intro-info' || intro === 'intro-carousel')) continue;
    for (const panel of activePanels(item)) {
      const text = panel.querySelector<HTMLElement>('.chat')?.innerText;
      if (!text?.trim()) return null;

      if (panel.classList.contains('flex-row') && panel.querySelector(':scope > svg')) {
        entries.push({ kind: 'narration', text });
        continue;
      }

      const row = bubbleRow(panel, item);
      if (!row) return null;

      const label = row.querySelector<HTMLElement>('span.caption1.wrap-break-word:not([aria-hidden="true"])')?.innerText.trim();

      if (row.classList.contains('ml-auto')) {
        entries.push({ kind: 'bubble', speaker: 'user', name: label || null, text });
      } else {
        const name = label || row.querySelector<HTMLImageElement>('img[alt]')?.alt.trim() || null;
        entries.push({ kind: 'bubble', speaker: 'character', name, text });
      }
    }
  }

  return entries;
}

function bubbleRow(panel: HTMLElement, item: HTMLElement): HTMLElement | null {
  for (let row = panel.parentElement; row && row !== item; row = row.parentElement) {
    if (row.classList.contains('flex-row') && row.classList.contains('items-start') && row.classList.contains('py-2')) return row;
  }

  return null;
}
