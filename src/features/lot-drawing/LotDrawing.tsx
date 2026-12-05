import type { DrawingState, DrawingFailure } from './useDrawingSession';
import { PaperLots } from './PaperLots';
import { FoldedPaper } from './FoldedPaper';
import { useDrawingOverlay } from './useDrawingOverlay';

const errorMessages: Record<DrawingFailure, string> = {
  'room-unavailable': '채팅방을 확인하지 못했어요. 다시 시도해 주세요.',
  'latest-timeout': '최신 대화를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
  'conversation-unavailable': '대화를 읽지 못했어요. 채팅을 새로고침한 뒤 다시 시도해 주세요.',
  'conversation-empty': '읽을 대화가 없어요. 대화를 나눈 뒤 다시 시도해 주세요.',
  'settings-unavailable': '키 설정을 확인하거나 열지 못했어요. 확장 관리 화면에서 이 확장의 세부정보 → 확장 프로그램 옵션을 열어 주세요.',
  'no-context': '최근 대화에서 제비뽑기 상황을 찾지 못했어요. 뽑기 조건을 대화로 정한 뒤 다시 실행해 주세요.',
  'invalid-configuration': '제비뽑기 구성을 확인하지 못했어요. 참가자와 뽑기 조건을 정한 뒤 다시 실행해 주세요.',
  'api-limited': 'Gemini API 이용 한도에 도달했어요. 이용량과 결제 설정을 확인한 뒤 다시 시도해 주세요.',
  'api-overloaded': 'Gemini 서버가 일시적으로 요청을 처리하지 못하고 있어요. 잠시 후 다시 시도해 주세요.',
  'api-unavailable': 'Gemini에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
  'generation-timeout': '제비뽑기 구성을 만드는 데 시간이 오래 걸려요. 잠시 후 다시 실행해 주세요.',
};

const keyMessages = {
  missing: 'Gemini API 키가 없어요. 설정에서 키를 저장한 뒤 다시 실행해 주세요.',
  invalid: 'Gemini API 키가 유효하지 않아요. 설정에서 키를 바꾼 뒤 다시 실행해 주세요.',
  forbidden: '이 키로 Gemini를 이용할 권한이 없어요. 키와 프로젝트 권한을 확인한 뒤 다시 실행해 주세요.',
};

type LotDrawingProps = {
  state: DrawingState;
  onClose: () => void;
  onOpenSettings: () => void;
  onSelectLot: (id: string) => void;
  onConfirm: () => void;
};

export function LotDrawing({ state, onClose, onOpenSettings, onSelectLot, onConfirm }: LotDrawingProps) {
  const dialog = useDrawingOverlay(state.status !== 'closed');

  if (state.status === 'closed') return null;

  return (
    <dialog ref={dialog} aria-label="제비뽑기" tabIndex={-1}
      onKeyDownCapture={event => {
        if (state.status === 'ready' && event.key === 'Escape') event.preventDefault();
      }}
      onCancel={event => {
        event.preventDefault();
        if (state.status !== 'ready') onClose();
      }}
      className="pointer-events-auto fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-hidden overscroll-none border-0 bg-surface-page p-0 text-content-primary outline-none touch-pan-y backdrop:bg-surface-page">
      <div className="mx-auto flex h-full w-full max-w-[640px] flex-col p-4">
        <div className="flex min-h-10 shrink-0 items-center justify-between gap-4">
          <h2 className="text-heading">제비뽑기</h2>
          {state.status !== 'ready' ? (
            <button type="button" aria-label="제비뽑기 닫기" onClick={onClose} className="flex size-10 shrink-0 items-center justify-center rounded-pill text-content-secondary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
        </div>

        {state.status === 'error' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-12 text-center">
            <p role="alert" className="max-w-[420px] text-chat leading-relaxed text-content-primary">{errorMessages[state.reason]}</p>
            <button type="button" onClick={onClose} className="min-h-10 rounded-8 bg-accent px-4 py-2 text-body font-medium hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-focus">채팅으로 돌아가기</button>
          </div>
        ) : state.status === 'ready' ? (
          <PaperLots description={state.game.description} pile={state.pile} selectedId={state.selectedLotId}
            selectedContent={state.game.lots.find(lot => lot.id === state.selectedLotId)?.content} onSelect={onSelectLot}
            onConfirm={state.result ? onConfirm : undefined} />
        ) : state.status === 'needs-key' ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <p role="status" className="text-body leading-relaxed text-content-secondary">{keyMessages[state.reason]}</p>
            <button type="button" onClick={onOpenSettings} className="mt-4 min-h-10 rounded-8 bg-accent px-4 py-2 text-body font-medium hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-focus">API 키 설정</button>
            <button type="button" onClick={onClose} className="mt-2 min-h-10 rounded-8 px-4 py-2 text-body text-content-secondary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus">채팅으로 돌아가기</button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-4 pb-12">
            <div className="grid size-44 place-items-center"><FoldedPaper folding /></div>
            <p role="status" className="mt-4 text-body font-medium text-content-primary">제비뽑기를 만들고 있어요.</p>
          </div>
        )}
      </div>
    </dialog>
  );
}
