import { useEffect, useRef, useState } from 'react';

import { hasApiKey, removeApiKey, saveApiKey } from './storage';

type Feedback = { role: 'status' | 'alert'; text: string };

export function useKeySettings() {
  const [value, setValue] = useState('');
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const mounted = useRef(false);
  const pending = useRef(true);

  useEffect(() => {
    mounted.current = true;
    let disposed = false;

    void hasApiKey().then(saved => {
      if (!disposed) setConfigured(saved);
    }, () => {
      if (!disposed) setFeedback({ role: 'alert', text: '저장한 키를 확인하지 못했어요. 설정 화면을 새로고침해 주세요.' });
    }).finally(() => {
      if (disposed) return;

      pending.current = false;
      setBusy(false);
    });

    return () => {
      disposed = true;
      mounted.current = false;
    };
  }, []);

  async function updateKey(action: 'save' | 'remove') {
    if (pending.current) return;

    if (action === 'save' && !value.trim()) {
      setFeedback({ role: 'alert', text: 'Gemini API 키를 입력해 주세요.' });
      return;
    }

    pending.current = true;
    setBusy(true);
    setFeedback(null);

    try {
      if (action === 'save') await saveApiKey(value);
      else await removeApiKey();
      if (!mounted.current) return;

      setConfigured(action === 'save');
      setValue('');
      setFeedback({
        role: 'status',
        text: action === 'save' ? 'API 키를 저장했어요. 채팅에서 /제비뽑기를 다시 실행해 주세요.' : '저장한 API 키를 삭제했어요.',
      });
    } catch {
      if (!mounted.current) return;

      setFeedback({ role: 'alert', text: action === 'save' ? 'API 키를 저장하지 못했어요. 다시 시도해 주세요.' : 'API 키를 삭제하지 못했어요. 다시 시도해 주세요.' });
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return { value, setValue, configured, busy, feedback, save: () => updateKey('save'), remove: () => updateKey('remove') };
}
