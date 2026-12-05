type ResultConfirmationProps = {
  onConfirm?: () => void;
};

export function ResultConfirmation({ onConfirm }: ResultConfirmationProps) {
  return (
    <button type="button" onClick={onConfirm} disabled={!onConfirm}
      className="min-h-10 rounded-pill border border-border-default px-6 py-2 text-body text-content-primary enabled:cursor-pointer enabled:hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed">
      {onConfirm ? '확인' : <span role="status">결과를 정리하는 중이에요.</span>}
    </button>
  );
}
