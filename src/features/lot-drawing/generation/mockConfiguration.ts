import { validateConfiguration, type DrawingConfiguration, type GenerationResult } from './configuration';

// 시연용 데이터. 실제 대화와 관계없이 당첨 1장과 꽝 3장을 사용한다.
const mockConfiguration: DrawingConfiguration = {
  purpose: '당번 정하기',
  description: '당번을 정해보세요.',
  resultNarration: {
    opening: '당번을 정하는 제비뽑기가 끝났다.',
    closing: '당첨된 사람이 당번을 맡게 되었다.',
  },
  participants: [
    { id: 'user', name: '사용자', role: 'user' },
    { id: 'friend-1', name: '친구 1', role: 'character' },
    { id: 'friend-2', name: '친구 2', role: 'character' },
    { id: 'friend-3', name: '친구 3', role: 'character' },
  ],
  lots: [
    { id: 'lot-1', content: '당첨', isWinner: true },
    { id: 'lot-2', content: '꽝', isWinner: false },
    { id: 'lot-3', content: '꽝', isWinner: false },
    { id: 'lot-4', content: '꽝', isWinner: false },
  ],
  promises: ['당첨자가 당번을 맡고 꽝인 사람은 맡지 않는다.'],
  allocation: 'one-per-participant',
  conditions: { participantNames: null, lotCount: 4, winnerCount: 1, conflict: false },
};

// 로딩을 확인할 때 조절한다. 실제 API 경로에는 지연을 추가하지 않는다.
const delayMs = 1500;

export async function requestMockConfiguration(_conversation: string, signal: AbortSignal): Promise<GenerationResult> {
  signal.throwIfAborted();

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, delayMs);

    function abort() {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
      reject(signal.reason);
    }

    signal.addEventListener('abort', abort, { once: true });
  });

  signal.throwIfAborted();
  return validateConfiguration(structuredClone(mockConfiguration));
}
