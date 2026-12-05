// 채팅 프레임과 상위 페이지가 공유하는 비밀이 아닌 설정이다.
// API 키를 보관하는 storage.local의 접근 제한은 변경하지 않는다.
export const mockModeKey = 'mockModeEnabled';

export async function readMockMode(): Promise<boolean> {
  const values = await chrome.storage.sync.get(mockModeKey);
  return values[mockModeKey] === true;
}

export async function saveMockMode(enabled: boolean): Promise<void> {
  await chrome.storage.sync.set({ [mockModeKey]: enabled });
}
