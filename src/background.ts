import { keyStatusRequest, openSettingsRequest } from './features/api-key/connection';
import { hasApiKey, restrictKeyAccess } from './features/api-key/storage';
import { serveGeneration } from './features/lot-drawing/generation/serveGeneration';

// 시작 시 접근을 제한하고, 읽기·쓰기 전에도 확인한다. 실패한 작업은 키를 반환하지 않는다.
void restrictKeyAccess().catch(() => {});

chrome.runtime.onConnect.addListener(serveGeneration);

chrome.runtime.onMessage.addListener((message: unknown, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !message || typeof message !== 'object' || !('type' in message)) return;

  if (message.type === keyStatusRequest) {
    void hasApiKey().then(configured => respond({ ok: true, configured }), () => respond({ ok: false }));
    return true;
  }

  if (message.type === openSettingsRequest) {
    void chrome.runtime.openOptionsPage().then(() => respond({ ok: true }), () => respond({ ok: false }));
    return true;
  }
});
