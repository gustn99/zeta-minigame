import type { PaperLayout } from './getPaperLayout';

export type PaperInteraction = {
  targetId: string | null;
  pressed: boolean;
  tiltX: number;
  tiltY: number;
  offsets: Map<string, { x: number; y: number }>;
};

export function clearPaperInteraction(): PaperInteraction {
  return { targetId: null, pressed: false, tiltX: 0, tiltY: 0, offsets: new Map() };
}

export function trackPaper(
  layout: PaperLayout,
  current: PaperInteraction,
  point: { x: number; y: number },
  pressed: boolean,
  targetId: string | null,
): PaperInteraction {
  const target = layout.papers.find(paper => paper.id === targetId);
  if (!target) return { ...clearPaperInteraction(), pressed };

  const offsets = new Map<string, { x: number; y: number }>();
  for (const paper of layout.papers) {
    if (paper.id === target.id) continue;

    const dx = paper.x - target.x;
    const dy = paper.y - target.y;
    const distance = Math.hypot(dx, dy) || 1;
    const proximity = Math.max(0, 1 - distance / (layout.paperWidth * 2.6));
    const amount = layout.paperWidth * (pressed ? 0.55 : 0.4) * proximity;
    offsets.set(paper.id, { x: dx / distance * amount, y: dy / distance * amount });
  }

  const offset = current.offsets.get(target.id);
  const dx = point.x - target.x - (offset?.x ?? 0);
  const dy = point.y - target.y - (offset?.y ?? 0);
  const angle = target.rotation * Math.PI / 180;
  const x = dx * Math.cos(angle) + dy * Math.sin(angle);
  const y = -dx * Math.sin(angle) + dy * Math.cos(angle);
  const clamp = (value: number) => Math.max(-1, Math.min(1, value));

  return {
    targetId: target.id,
    pressed,
    tiltX: pressed ? -clamp(y / (layout.paperHeight / 2)) * 14 : 0,
    tiltY: pressed ? clamp(x / (layout.paperWidth / 2)) * 14 : 0,
    offsets,
  };
}
