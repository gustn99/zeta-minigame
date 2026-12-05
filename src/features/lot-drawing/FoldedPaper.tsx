import type { CSSProperties } from 'react';

import { usePaperText } from './usePaperText';

function PaperFaces() {
  return (
    <>
      <span className="paper-front" />
      <span className="paper-back" />
    </>
  );
}

type FoldedPaperProps = { folding?: boolean; content?: string; unfolded?: boolean; displayScale?: number };

export function FoldedPaper({ folding = false, content, unfolded = false, displayScale = 1 }: FoldedPaperProps) {
  const { area, text } = usePaperText(content, unfolded, displayScale);
  const shortLabel = !!content && !/\s/.test(content) && Array.from(content).length <= 6;

  return (
    <div aria-hidden={unfolded ? undefined : true} className={`folded-paper${folding ? ' folded-paper--folding' : ''}${unfolded ? ' folded-paper--unfolded' : ''}`}
      style={{ '--paper-display-scale': displayScale > 0 ? displayScale : 1 } as CSSProperties}>
      <div className="paper-fold">
        <div className="paper-panel paper-base">
          <PaperFaces />
          <div className="paper-panel paper-upper">
            <PaperFaces />
          </div>
          <div className="paper-panel paper-right">
            <PaperFaces />
            <div className="paper-panel paper-upper-right">
              <PaperFaces />
            </div>
          </div>
        </div>

        {unfolded ? (
          <div className="paper-sheet">
            <div ref={area} data-drawing-scroll role="region" aria-label="선택한 제비 내용" tabIndex={0} className="paper-reading">
              {content !== undefined ? <span ref={text} role="status" className={`paper-text${shortLabel ? ' paper-text--label' : ''}`}>{content}</span> : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
