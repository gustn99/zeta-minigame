import type { DrawingState, DrawingFailure } from './useDrawingSession';

const errorMessages: Record<DrawingFailure, string> = {
  'room-unavailable': '채팅방을 확인하지 못했어요. /제비뽑기로 다시 시도해 주세요.',
  'latest-timeout': '최신 대화를 확인하지 못했어요. 잠시 후 /제비뽑기로 다시 시도해 주세요.',
  'conversation-unavailable': '대화를 읽지 못했어요. 채팅을 새로고침한 뒤 /제비뽑기로 다시 시도해 주세요.',
  'conversation-empty': '읽을 대화가 없어요. 대화를 나눈 뒤 /제비뽑기로 다시 시도해 주세요.',
  'settings-unavailable': '키 설정을 확인하거나 열지 못했어요. 확장 관리 화면에서 이 확장의 세부정보 → 확장 프로그램 옵션을 열어 주세요.',
};

const progressMessages = {
  'checking-room': '채팅방을 확인하고 있어요.',
  'checking-key': 'API 키 등록 여부를 확인하고 있어요.',
  'reading-conversation': '최근 대화를 확인하고 있어요.',
  ready: '최근 대화를 확인했어요.',
};

type LotDrawingProps = { state: DrawingState; onClose: () => void; onOpenSettings: () => void };

export function LotDrawing({ state, onClose, onOpenSettings }: LotDrawingProps) {
  if (state.status === 'closed') return null;

  return (
    <div className="pointer-events-auto fixed top-20 right-4 left-4 mx-auto max-w-[420px] rounded-16 bg-surface-raised p-4 text-content-primary elevation-command-menu">
      {state.status === 'error' ? (
        <p role="alert" className="text-body">{errorMessages[state.reason]}</p>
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

          {state.status === 'needs-key' ? (
            <>
              <p role="status" className="mt-3 text-body text-content-secondary">Gemini API 키가 없어요. 설정에서 키를 저장한 뒤 /제비뽑기를 다시 실행해 주세요.</p>
              <button type="button" onClick={onOpenSettings} className="mt-4 min-h-10 rounded-8 bg-accent px-4 py-2 text-body font-medium hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-focus">API 키 설정</button>
            </>
          ) : (
            <p role="status" className="mt-3 text-body text-content-secondary">
              {progressMessages[state.status]}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
