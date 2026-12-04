export const commands = [
  { id: 'lot-drawing', name: '/제비뽑기', description: '캐릭터와 함께 종이 제비를 뽑아요.' },
] as const;

export type Command = typeof commands[number];
