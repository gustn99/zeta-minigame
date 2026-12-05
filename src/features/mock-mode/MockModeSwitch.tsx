import { useMockMode } from './useMockMode';

export function MockModeSwitch() {
  const { enabled, saving, error, toggle } = useMockMode();

  let statusText = enabled ? '켜짐' : '꺼짐';
  if (enabled === null) statusText = error ? '확인 실패' : '확인 중';
  if (saving) statusText = '저장 중';

  return (
    <aside aria-label="시연 설정" className="pointer-events-auto fixed left-2 top-2 flex max-w-64 flex-col items-start gap-1 rounded-12 bg-surface-raised p-2 elevation-command-menu">
      <button
        type="button"
        role="switch"
        aria-label="목 모드"
        aria-checked={enabled === true}
        aria-describedby="mock-mode-description"
        disabled={enabled === null || saving}
        onClick={toggle}
        className="flex min-h-10 cursor-pointer items-center gap-3 rounded-8 px-2 text-body text-content-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-wait"
      >
        <span>목 모드</span>
        <span aria-hidden="true" className={`flex h-6 w-10 items-center rounded-pill p-1 ${enabled ? 'justify-end bg-accent' : 'justify-start bg-surface-hover'}`}>
          <span className="h-4 w-4 rounded-pill bg-content-primary" />
        </span>
        <span aria-hidden="true" className="text-caption text-content-secondary">
          {statusText}
        </span>
      </button>
      <p id="mock-mode-description" className="px-2 text-caption text-content-muted">다음 제비뽑기부터 적용돼요.</p>
      {error ? <p role="alert" className="px-2 text-caption text-content-primary">{error}</p> : null}
    </aside>
  );
}
