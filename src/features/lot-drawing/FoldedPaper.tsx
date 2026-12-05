import type { CSSProperties } from 'react';

function PaperFaces() {
  return (
    <>
      <span className="paper-front" />
      <span className="paper-back" />
    </>
  );
}

type FoldedPaperProps = { folding?: boolean; content?: string; unfolded?: boolean };

export function FoldedPaper({ folding = false, content, unfolded = false }: FoldedPaperProps) {
  const text = content ?? '';
  const lineCount = text.split('\n').length;
  const textRatio = Math.min(0.78, 1.6 / Math.sqrt(Math.max(1, Array.from(text).length)), 2.32 / (1.3 * lineCount));

  return (
    <div aria-hidden="true" className={`folded-paper${folding ? ' folded-paper--folding' : ''}${unfolded ? ' folded-paper--unfolded' : ''}`}
      style={{ '--paper-text-ratio': textRatio } as CSSProperties}>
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
            {content !== undefined ? <span className="paper-text">{content}</span> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
