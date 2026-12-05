export const drawingConfiguration = {
  purpose: '청소 당번 정하기',
  description: '청소 당번을 정해보세요.',
  resultNarration: {
    opening: '청소 당번을 정하는 제비뽑기가 끝났다.',
    closing: '당첨된 사람이 칠판을 닦게 되었다.',
  },
  participants: [
    { id: 'user', name: '사용자', role: 'user' },
    { id: 'ai', name: '아이', role: 'character' },
  ],
  lots: [
    { id: 'duty', content: '칠판 닦기', isWinner: true },
    { id: 'rest', content: '오늘은 쉬기', isWinner: false },
  ],
  promises: ['당첨된 사람이 칠판을 닦는다.'],
  allocation: 'one-per-participant',
  conditions: { participantNames: ['사용자', '아이'], lotCount: 2, winnerCount: 1, conflict: false },
};

export function interactionResponse(generation = { found: true, game: drawingConfiguration }) {
  return {
    status: 'completed',
    steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(generation) }] }],
  };
}
