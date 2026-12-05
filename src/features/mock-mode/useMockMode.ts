import { useEffect, useState } from 'react';

import { mockModeKey, readMockMode, saveMockMode } from '../../integrations/extension/mockMode';

export function useMockMode() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let changed = false;

    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'sync' || !Object.hasOwn(changes, mockModeKey)) return;

      changed = true;
      setEnabled(changes[mockModeKey].newValue === true);
      setError(null);
    };

    chrome.storage.onChanged.addListener(onChange);
    readMockMode().then(value => {
      if (active && !changed) setEnabled(value);
    }).catch(() => {
      if (active && !changed) setError('설정을 읽지 못했어요. 페이지를 새로고침해 주세요.');
    });

    return () => {
      active = false;
      chrome.storage.onChanged.removeListener(onChange);
    };
  }, []);

  const toggle = async () => {
    if (enabled === null || saving) return;

    setSaving(true);
    setError(null);

    try {
      const next = !enabled;
      await saveMockMode(next);
      setEnabled(next);
    } catch {
      setError('설정을 저장하지 못했어요. 다시 눌러 주세요.');
    } finally {
      setSaving(false);
    }
  };

  return { enabled, saving, error, toggle };
}
