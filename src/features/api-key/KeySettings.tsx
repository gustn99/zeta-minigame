import { useKeySettings } from './useKeySettings';

export function KeySettings() {
  const { value, setValue, configured, busy, feedback, save, remove } = useKeySettings();

  return (
    <main className="min-h-dvh bg-surface-page px-4 py-8 text-content-primary">
      <div className="mx-auto max-w-[560px]">
        <h1 className="text-title">제타 미니게임 설정</h1>

        <section aria-labelledby="key-heading" className="mt-6 rounded-16 bg-surface-raised p-4">
          <h2 id="key-heading" className="text-heading">Gemini API 키</h2>
          <p className="mt-3 text-body leading-relaxed text-content-secondary">
            본인의 키를 등록해 주세요. 키는 이 브라우저의 확장 저장소에 보관합니다.
          </p>
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="mt-3 inline-block text-body text-accent-text underline focus-visible:outline-2 focus-visible:outline-focus">
            Google AI Studio에서 키 발급·관리
          </a>

          <p className="mt-4 text-body text-content-secondary">
            {configured === null ? (busy ? '키 등록 여부를 확인하고 있어요.' : '키 등록 여부를 확인하지 못했어요.') : configured ? '저장된 API 키가 있어요.' : '저장된 API 키가 없어요.'}
          </p>

          <form className="mt-4" onSubmit={event => { event.preventDefault(); void save(); }}>
            <label htmlFor="api-key" className="block text-body font-medium">API 키 입력</label>
            <input id="api-key" type="password" autoComplete="new-password" spellCheck={false}
              value={value} onChange={event => setValue(event.target.value)} disabled={busy}
              aria-describedby="key-help" className="mt-2 min-h-10 w-full rounded-8 border border-border-default bg-surface-page px-3 py-2 text-body focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50" />
            <p id="key-help" className="mt-2 text-caption text-content-muted">
              저장된 키는 다시 표시하지 않아요. 새 키를 저장하면 기존 키를 바꿉니다. 저장만으로 키의 유효성이나 API 연결을 확인하지는 않습니다.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" disabled={busy} className="min-h-10 rounded-8 bg-accent px-4 py-2 text-body font-medium hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50">키 저장</button>
              <button type="button" disabled={busy || !configured} onClick={() => void remove()} className="min-h-10 rounded-8 bg-surface-hover px-4 py-2 text-body focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-50">저장한 키 삭제</button>
            </div>
          </form>

          {busy && <p role="status" className="mt-3 text-body text-content-secondary">설정을 처리하고 있어요.</p>}
          {feedback && <p role={feedback.role} className="mt-3 text-body text-content-secondary">{feedback.text}</p>}
        </section>

        <section aria-labelledby="data-heading" className="mt-6 space-y-3 text-body leading-relaxed text-content-secondary">
          <h2 id="data-heading" className="text-heading text-content-primary">대화와 API 이용 안내</h2>
          <p>제비뽑기를 자동 구성할 때 최근 말풍선 최대 20개와 해당 구간의 나레이션을 Google의 Gemini API로 전송합니다. 현재 버전은 키 설정과 대화 확인까지만 제공하며, 아직 외부 API로 대화를 보내지 않습니다.</p>
          <p>브라우저에 저장한 키는 완전한 비밀로 보호되지 않습니다. 공유 기기에서는 사용 후 키를 삭제하고, 노출이 의심되면 Google AI Studio에서 키를 폐기해 주세요.</p>
          <p>확장 자체의 별도 과금은 없습니다. 키 발급과 API 호출의 무료 이용 여부는 다르며, 모델·이용량·계정 조건에 따라 API 비용이 발생할 수 있습니다.</p>
          <a href="https://aistudio.google.com/docs/billing" target="_blank" rel="noreferrer" className="inline-block text-accent-text underline focus-visible:outline-2 focus-visible:outline-focus">Google의 API 결제·이용 조건 확인</a>
        </section>
      </div>
    </main>
  );
}
