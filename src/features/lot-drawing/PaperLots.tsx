import type { CSSProperties } from 'react';

import type { PaperPlacement } from './createPaperPile';
import { FoldedPaper } from './FoldedPaper';

type PaperLotsProps = {
  description: string;
  pile: readonly PaperPlacement[];
};

export function PaperLots({ description, pile }: PaperLotsProps) {
  const scale = Math.min(1, Math.sqrt(12 / pile.length));

  return (
    <div data-drawing-scroll role="region" aria-label="제비뽑기 설명과 제비" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-none touch-pan-y px-1 pb-6 focus-visible:outline-2 focus-visible:outline-focus">
      <p role="status" className="mt-3 text-body leading-relaxed text-content-secondary">
        {description}
      </p>

      <ul aria-label="내용을 가린 제비" className="paper-pile">
        {pile.map(paper => (
          <li key={paper.id} aria-label="접힌 제비" className="scattered-paper" style={{
            '--paper-x': paper.x,
            '--paper-y': paper.y,
            '--paper-rotation': `${paper.rotation}deg`,
            '--paper-layer': paper.layer,
            '--paper-scale': scale,
          } as CSSProperties}>
            <FoldedPaper />
          </li>
        ))}
      </ul>
    </div>
  );
}
