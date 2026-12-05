export function FoldedPaper({ folding = false }: { folding?: boolean }) {
  return (
    <div aria-hidden="true" className={`folded-paper${folding ? ' folded-paper--folding' : ''}`}>
      <div className="paper-fold">
        <div className="paper-panel paper-base">
          <span className="paper-front" /><span className="paper-back" />
          <div className="paper-panel paper-upper">
            <span className="paper-front" /><span className="paper-back" />
          </div>
          <div className="paper-panel paper-right">
            <span className="paper-front" /><span className="paper-back" />
            <div className="paper-panel paper-upper-right">
              <span className="paper-front" /><span className="paper-back" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
