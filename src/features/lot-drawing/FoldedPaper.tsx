import type { CSSProperties } from 'react';

function PaperFaces({ content }: { content?: string }) {
  return (
    <>
      <span className="paper-front">{content !== undefined ? <span className="paper-text">{content}</span> : null}</span>
      <span className="paper-back" />
    </>
  );
}

export function FoldedPaper({ folding = false, content }: { folding?: boolean; content?: string }) {
  const text = content ?? '';
  const lineCount = text.split('\n').length;
  const textRatio = Math.min(0.78, 1.6 / Math.sqrt(Math.max(1, Array.from(text).length)), 2.32 / (1.3 * lineCount));

  return (
    <div aria-hidden="true" className={`folded-paper${folding ? ' folded-paper--folding' : ''}`}
      style={{ '--paper-text-ratio': textRatio } as CSSProperties}>
      <div className="paper-fold">
        <div className="paper-panel paper-base">
          <PaperFaces content={content} />
          <div className="paper-panel paper-upper">
            <PaperFaces content={content} />
          </div>
          <div className="paper-panel paper-right">
            <PaperFaces content={content} />
            <div className="paper-panel paper-upper-right">
              <PaperFaces content={content} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
