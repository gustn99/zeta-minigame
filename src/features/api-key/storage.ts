const keyName = 'geminiApiKey';

// content script에서는 키 원문을 읽을 수 없도록 저장소 전체의 접근 범위를 제한한다.
export async function restrictKeyAccess() {
  await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
}

export async function hasApiKey() {
  return (await readApiKey()) !== null;
}

// 백그라운드의 Gemini 호출에만 전달하며 content script에는 반환하지 않는다.
export async function readApiKey(): Promise<string | null> {
  await restrictKeyAccess();

  const values = await chrome.storage.local.get(keyName);
  return typeof values[keyName] === 'string' && values[keyName].trim() ? values[keyName].trim() : null;
}

export async function saveApiKey(value: string) {
  const key = value.trim();
  if (!key) throw new Error('empty-key');

  await restrictKeyAccess();
  await chrome.storage.local.set({ [keyName]: key });
}

export async function removeApiKey() {
  await restrictKeyAccess();
  await chrome.storage.local.remove(keyName);
}
