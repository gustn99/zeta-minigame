export const keyStatusRequest = 'zeta-minigames:key-status';
export const openSettingsRequest = 'zeta-minigames:open-settings';

export async function isKeyConfigured(): Promise<boolean> {
  const response: unknown = await chrome.runtime.sendMessage({ type: keyStatusRequest });
  if (!response || typeof response !== 'object' || !('ok' in response) || response.ok !== true
    || !('configured' in response) || typeof response.configured !== 'boolean') {
    throw new Error('key-status-unavailable');
  }

  return response.configured;
}

export async function openKeySettings() {
  const response: unknown = await chrome.runtime.sendMessage({ type: openSettingsRequest });
  if (!response || typeof response !== 'object' || !('ok' in response) || response.ok !== true) {
    throw new Error('settings-unavailable');
  }
}
