import type { DrawingConfiguration } from './configuration';

export function resolveUserName(game: DrawingConfiguration, displayedName: string | null): DrawingConfiguration {
  const user = game.participants.find(participant => participant.role === 'user')!;
  const aliases = new Set(['사용자', '나', '플레이어', 'user']);
  const name = displayedName ?? (aliases.has(user.name) ? '나' : user.name);
  aliases.add(user.name);
  const participantNames = new Set([...aliases, ...game.participants.map(participant => participant.name)]);
  const containsNames = game.lots.every(lot => participantNames.has(lot.content));

  // 참가자 이름으로 구성된 제비만 고쳐 역할·문장에 쓰인 같은 단어를 보존한다.
  return {
    ...game,
    participants: game.participants.map(participant => participant.role === 'user' ? { ...participant, name } : participant),
    lots: containsNames ? game.lots.map(lot => aliases.has(lot.content) ? { ...lot, content: name } : lot) : game.lots,
    conditions: {
      ...game.conditions,
      participantNames: game.conditions.participantNames?.map(participant => aliases.has(participant) ? name : participant) ?? null,
    },
  };
}
