export type Participant = { id: string; name: string; role: 'user' | 'character' };
export type Lot = { id: string; content: string; isWinner: boolean };
export type ResultNarration = { opening: string; closing: string };

export type DrawingConfiguration = {
  purpose: string;
  description: string;
  resultNarration: ResultNarration;
  participants: Participant[];
  lots: Lot[];
  promises: string[];
  allocation: 'one-per-participant';
  conditions: {
    participantNames: string[] | null;
    lotCount: number | null;
    winnerCount: number | null;
    conflict: boolean;
  };
};

export type GenerationFailure = 'no-context' | 'invalid-configuration' | 'key-missing' | 'key-invalid'
  | 'api-forbidden' | 'api-limited' | 'api-overloaded' | 'api-unavailable' | 'generation-timeout';

export type GenerationDiagnostic = {
  stage: 'key-storage' | 'extension-connection' | 'network' | 'api-response' | 'background';
  httpStatus?: number;
};

export type GenerationResult =
  | { ok: true; game: DrawingConfiguration }
  | { ok: false; reason: GenerationFailure; diagnostic?: GenerationDiagnostic };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isParticipant(value: unknown): value is Participant {
  return isRecord(value) && isText(value.id) && isText(value.name)
    && (value.role === 'user' || value.role === 'character');
}

function isLot(value: unknown): value is Lot {
  return isRecord(value) && isText(value.id) && isText(value.content) && typeof value.isWinner === 'boolean';
}

function isCount(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
}

function normalize(value: string) {
  return value.trim().normalize('NFC');
}

export function validateConfiguration(value: unknown): GenerationResult {
  const invalid: GenerationResult = { ok: false, reason: 'invalid-configuration' };
  if (!isRecord(value) || !isText(value.purpose) || value.allocation !== 'one-per-participant') return invalid;
  if (!isText(value.description) || /[\r\n]/.test(value.description.trim())) return invalid;
  if (!Array.isArray(value.participants) || !value.participants.length || !value.participants.every(isParticipant)) return invalid;
  if (!Array.isArray(value.lots) || !value.lots.length || !value.lots.every(isLot)) return invalid;
  if (!Array.isArray(value.promises) || !value.promises.every(isText)) return invalid;

  const narration = value.resultNarration;
  if (!isRecord(narration) || !isText(narration.opening) || /[\r\n]/.test(narration.opening.trim())
    || typeof narration.closing !== 'string') return invalid;
  if (value.promises.length > 0 && !narration.closing.trim()) return invalid;
  if (value.promises.length === 0 && narration.closing.trim()) return invalid;

  const conditions = value.conditions;
  if (!isRecord(conditions) || typeof conditions.conflict !== 'boolean' || conditions.conflict) return invalid;
  if (!isCount(conditions.lotCount) || !isCount(conditions.winnerCount)) return invalid;
  if (conditions.participantNames !== null && (!Array.isArray(conditions.participantNames)
    || !conditions.participantNames.length || !conditions.participantNames.every(isText))) return invalid;

  const participants = value.participants;
  const lots = value.lots;
  if (participants.filter(participant => participant.role === 'user').length !== 1) return invalid;
  if (new Set(participants.map(participant => normalize(participant.id))).size !== participants.length) return invalid;
  if (new Set(lots.map(lot => normalize(lot.id))).size !== lots.length) return invalid;
  if (lots.length < participants.length) return invalid;

  if (conditions.lotCount !== null && conditions.lotCount !== lots.length) return invalid;
  if (conditions.winnerCount !== null && conditions.winnerCount !== lots.filter(lot => lot.isWinner).length) return invalid;

  if (conditions.participantNames !== null) {
    const expected = conditions.participantNames.map(normalize).sort();
    const actual = participants.map(participant => normalize(participant.name)).sort();
    if (expected.length !== actual.length || expected.some((name, index) => name !== actual[index])) return invalid;
  }

  // 응답의 알 수 없는 필드를 다음 단계나 콘솔로 전달하지 않는다.
  return {
    ok: true,
    game: {
      purpose: value.purpose.trim(),
      description: value.description.trim(),
      resultNarration: { opening: narration.opening.trim(), closing: narration.closing.trim() },
      participants: participants.map(({ id, name, role }) => ({ id: normalize(id), name: normalize(name), role })),
      lots: lots.map(({ id, content, isWinner }) => ({ id: normalize(id), content: content.trim(), isWinner })),
      promises: value.promises.map(promise => promise.trim()),
      allocation: 'one-per-participant',
      conditions: {
        participantNames: conditions.participantNames === null ? null : conditions.participantNames.map(normalize),
        lotCount: conditions.lotCount,
        winnerCount: conditions.winnerCount,
        conflict: false,
      },
    },
  };
}

export function parseGeneration(value: unknown): GenerationResult {
  if (!isRecord(value) || typeof value.found !== 'boolean') return { ok: false, reason: 'invalid-configuration' };
  if (!value.found) return value.game === null ? { ok: false, reason: 'no-context' } : { ok: false, reason: 'invalid-configuration' };

  return validateConfiguration(value.game);
}
