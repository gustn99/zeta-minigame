import { useEffect, useState, type CSSProperties } from 'react';

import type { PaperPlacement } from './createPaperPile';
import { FoldedPaper } from './FoldedPaper';
import { usePaperSelection } from './usePaperSelection';

type PaperLotsProps = {
  description: string;
  pile: readonly PaperPlacement[];
  selectedId: string | null;
  selectedContent?: string;
  onSelect: (id: string) => void;
  onConfirm?: () => void;
};

export function PaperLots({ description, pile, selectedId, selectedContent, onSelect, onConfirm }: PaperLotsProps) {
  const { stage, layout, interaction, begin, move, finish, interrupt, leave, choose } = usePaperSelection(pile, selectedId, onSelect);
  const [arrived, setArrived] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const skipArrival = () => {
      if (preference.matches) setArrived(true);
    };

    skipArrival();
    preference.addEventListener('change', skipArrival);
    return () => preference.removeEventListener('change', skipArrival);
  }, []);

  useEffect(() => {
    if (selectedId === null) return;

    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2700;
    const timer = window.setTimeout(() => setOpened(true), delay);
    return () => window.clearTimeout(timer);
  }, [selectedId]);

  const openScale = Math.min(layout.width * 0.9 / (2 * layout.paperWidth), layout.height * 0.56 / (2 * layout.paperHeight), 3.2);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p role="status" className="mt-3 text-body leading-relaxed text-content-secondary">{description}</p>

      <div ref={stage} role="group" aria-label="제비 고르기"
        aria-busy={!arrived}
        className={`paper-stage${!arrived ? ' paper-stage--arriving' : ''}${interaction.targetId !== null ? ' paper-stage--targeted' : ''}${selectedId !== null ? ' paper-stage--selected' : ''}`}
        onPointerDown={begin} onPointerMove={move} onPointerUp={finish}
        onPointerCancel={interrupt} onLostPointerCapture={interrupt} onPointerLeave={leave}
        style={{ '--paper-width': `${layout.paperWidth}px`, '--paper-height': `${layout.paperHeight}px`, '--paper-foreground': pile.length + 4 } as CSSProperties}>
        <ul aria-label="내용을 가린 제비" className="paper-pile">
          {layout.papers.map(paper => {
            const targeted = interaction.targetId === paper.id;
            const selected = selectedId === paper.id;
            const offset = interaction.offsets.get(paper.id);
            const state = selected ? ' paper--open' : targeted ? (interaction.pressed ? ' paper--grabbed' : ' paper--hovered') : '';
            const layer = selected ? pile.length + 3 : targeted ? pile.length + (interaction.pressed ? 2 : 1) : paper.layer;
            const arrivalDelay = pile.length > 1 ? (paper.layer - 1) / (pile.length - 1) * Math.min(240, (pile.length - 1) * 40) : 0;

            return (
              <li key={paper.id} aria-label={selected ? '선택한 제비' : '접힌 제비'} className={`scattered-paper${state}`} style={{
                '--paper-x': `${selected ? layout.width / 2 : paper.x}px`,
                '--paper-y': `${selected ? layout.height * 0.46 : paper.y}px`,
                '--paper-rotation': `${selected ? (paper.rotation > 180 ? 360 : 0) : paper.rotation}deg`,
                '--paper-layer': layer,
                '--paper-base-scale': paper.scale,
                '--paper-open-scale': openScale,
                '--paper-offset-x': `${offset?.x ?? 0}px`,
                '--paper-offset-y': `${offset?.y ?? 0}px`,
                '--paper-opening': `${paper.opening}deg`,
                '--paper-tilt-x': `${targeted ? interaction.tiltX : 0}deg`,
                '--paper-tilt-y': `${targeted ? interaction.tiltY : 0}deg`,
                '--paper-arrival-delay': `${arrivalDelay}ms`,
                '--paper-arrival-drift': `${Math.sin(paper.rotation * Math.PI / 180) * 12}px`,
                '--paper-arrival-turn': `${Math.cos(paper.rotation * Math.PI / 180) * 8}deg`,
              } as CSSProperties}>
                <div className="paper-arrival" onAnimationEnd={event => {
                  if (event.target === event.currentTarget && paper.layer === pile.length) setArrived(true);
                }}>
                  <button type="button" aria-label={selected ? '선택한 제비' : '접힌 제비'} aria-pressed={selected}
                    disabled={!arrived || selectedId !== null} onClick={event => { if (event.detail === 0) choose(paper.id); }} className="paper-choice">
                    <FoldedPaper content={selected ? selectedContent : undefined} unfolded={selected && opened} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {opened ? (
          <footer className="paper-confirm">
            <p role="status" className="sr-only">{selectedContent}</p>
            <button type="button" onClick={onConfirm} disabled={!onConfirm}
              className="min-h-10 rounded-pill border border-border-default px-6 py-2 text-body text-content-primary enabled:cursor-pointer enabled:hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed">확인</button>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
