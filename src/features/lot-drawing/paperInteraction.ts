import type { PaperLayout, PositionedPaper } from './getPaperLayout';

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

export function trackPaper(layout: PaperLayout, current: PaperInteraction, point: { x: number; y: number }, pressed: boolean): PaperInteraction {
  const hit = (paper: PositionedPaper) => {
    const offset = current.offsets.get(paper.id);
    const dx = point.x - paper.x - (offset?.x ?? 0);
    const dy = point.y - paper.y - (offset?.y ?? 0);
    const angle = paper.rotation * Math.PI / 180;
    const x = dx * Math.cos(angle) + dy * Math.sin(angle);
    const y = -dx * Math.sin(angle) + dy * Math.cos(angle);

    return Math.abs(x) <= layout.paperWidth * paper.scale * 0.55
      && Math.abs(y) <= layout.paperHeight * paper.scale * 0.55 ? { paper, x, y } : null;
  };

  // 현재 대상 영역에 있는 동안은 유지하고, 벗어나면 다른 종이로 바꾼다.
  const previous = layout.papers.find(paper => paper.id === current.targetId);
  let target = previous ? hit(previous) : null;
  if (!target) {
    for (const paper of layout.papers) {
      const candidate = hit(paper);
      if (candidate && (!target || candidate.paper.layer > target.paper.layer)) target = candidate;
    }
  }

  if (!target) return { ...clearPaperInteraction(), pressed };

  const offsets = new Map<string, { x: number; y: number }>();
  for (const paper of layout.papers) {
    if (paper.id === target.paper.id) continue;

    const dx = paper.x - target.paper.x;
    const dy = paper.y - target.paper.y;
    const distance = Math.hypot(dx, dy) || 1;
    const proximity = Math.max(0, 1 - distance / (layout.paperWidth * 2.6));
    const amount = layout.paperWidth * (pressed ? 0.55 : 0.4) * proximity;
    offsets.set(paper.id, { x: dx / distance * amount, y: dy / distance * amount });
  }

  const clamp = (value: number) => Math.max(-1, Math.min(1, value));
  return {
    targetId: target.paper.id,
    pressed,
    tiltX: pressed ? -clamp(target.y / (layout.paperHeight / 2)) * 14 : 0,
    tiltY: pressed ? clamp(target.x / (layout.paperWidth / 2)) * 14 : 0,
    offsets,
  };
}
