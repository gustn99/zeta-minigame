export type ConversationEntry =
  | { kind: 'bubble'; speaker: 'user'; text: string }
  | { kind: 'bubble'; speaker: 'character'; name: string | null; text: string }
  | { kind: 'narration'; text: string };

export type ConversationContext = {
  entries: readonly ConversationEntry[];
  bubbleCount: number;
  text: string;
};

export type ConversationFailure = 'unavailable' | 'unreadable' | 'latest-timeout' | 'empty';

export type ConversationResult =
  | { ok: true; context: ConversationContext }
  | { ok: false; reason: ConversationFailure };

const MAX_BUBBLES = 20;

export function selectRecentContext(entries: readonly ConversationEntry[]): ConversationContext {
  let start = 0;
  let bubbleCount = 0;

  // 제외한 이전 말풍선 뒤에 이어지는 나레이션도 선택한 구간에 남긴다.
  for (let index = entries.length - 1; index >= 0; index--) {
    if (entries[index].kind !== 'bubble') continue;

    if (bubbleCount === MAX_BUBBLES) {
      start = index + 1;
      break;
    }

    bubbleCount++;
  }

  const selected = entries.slice(start);

  return { entries: selected, bubbleCount, text: selected.map(serializeEntry).join('\n') };
}

function serializeEntry(entry: ConversationEntry): string {
  if (entry.kind === 'narration') return `[나레이션] ${entry.text}`;
  if (entry.speaker === 'user') return `[사용자] ${entry.text}`;

  const speaker = entry.name ? `[캐릭터: ${entry.name}]` : '[캐릭터]';

  return `${speaker} ${entry.text}`;
}
