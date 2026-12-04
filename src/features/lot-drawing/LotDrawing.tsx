import type { DrawingState } from './useDrawingSession';

type LotDrawingProps = { state: DrawingState; onClose: () => void };

export function LotDrawing({ state, onClose }: LotDrawingProps) {
  if (state === 'closed') return null;

  return (
    <div className="pointer-events-auto fixed top-20 right-4 left-4 mx-auto max-w-[420px] rounded-16 bg-surface-raised p-4 text-content-primary elevation-command-menu">
      {state === 'room-unavailable' ? (
        <p role="alert" className="text-body">채팅방을 확인하지 못했어요. /제비뽑기로 다시 시도해 주세요.</p>
      ) : (
        <section role="dialog" aria-label="제비뽑기">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-heading">제비뽑기</h2>
            <button type="button" aria-label="제비뽑기 닫기" onClick={onClose} className="flex size-10 shrink-0 items-center justify-center rounded-pill text-content-secondary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <p role="status" className="mt-3 text-body text-content-secondary">
            {state === 'checking-room' ? '채팅방을 확인하고 있어요.' : '종이 제비를 뽑아 역할을 정해요.'}
          </p>
        </section>
      )}
    </div>
  );
}
