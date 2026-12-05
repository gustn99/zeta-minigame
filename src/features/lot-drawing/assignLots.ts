import type { DrawingConfiguration, Lot, Participant } from './generation/configuration';

export type LotAssignment = { participant: Participant; lot: Lot };
export type DrawingResult = { assignments: LotAssignment[]; promises: string[] };

// 참가자·제비 식별자의 유일성은 생성 검증에서 확인한 구성을 받는다.
export function assignLots(game: DrawingConfiguration, selectedLotId: string, random: () => number): DrawingResult | null {
  const users = game.participants.filter(participant => participant.role === 'user');
  const selected = game.lots.find(lot => lot.id === selectedLotId);
  if (users.length !== 1 || !selected || game.lots.length < game.participants.length) return null;

  const remaining = game.lots.filter(lot => lot.id !== selectedLotId);
  const characters = game.participants.filter(participant => participant.role === 'character');
  const assignments: LotAssignment[] = [{ participant: users[0], lot: selected }];

  for (const participant of characters) {
    const index = remaining.length > 1 ? Math.floor(random() * remaining.length) : 0;
    const [lot] = remaining.splice(index, 1);
    assignments.push({ participant, lot });
  }

  return { assignments, promises: [...game.promises] };
}
