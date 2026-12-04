export function LotDrawing({ onClose }: { onClose: () => void }) {
  return (
    <section role="dialog" aria-label="제비뽑기" className="pointer-events-auto fixed top-20 right-4 left-4 mx-auto max-w-[420px] rounded-16 bg-surface-raised p-4 text-content-primary elevation-command-menu">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-heading">제비뽑기</h2>
        <button type="button" aria-label="제비뽑기 닫기" onClick={onClose} className="flex size-10 shrink-0 items-center justify-center rounded-pill text-content-secondary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <p className="mt-3 text-body text-content-secondary">캐릭터와 함께 종이 제비를 뽑아요.</p>
    </section>
  );
}
