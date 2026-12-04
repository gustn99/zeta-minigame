import { useCallback, useEffect, useRef, useState } from 'react';

import { connectRoom } from '../../integrations/zeta/roomMessaging';
import { isKeyConfigured, openKeySettings } from '../api-key/connection';

import type { ConversationContext } from './context/conversation';
import { readLatestConversation } from './context/readLatestConversation';

export type DrawingFailure = 'room-unavailable' | 'latest-timeout' | 'conversation-unavailable' | 'conversation-empty' | 'settings-unavailable';

export type DrawingState =
  | { status: 'closed' | 'checking-room' | 'checking-key' | 'needs-key' | 'reading-conversation' | 'ready' }
  | { status: 'error'; reason: DrawingFailure };

export function useDrawingSession() {
  const [state, setState] = useState<DrawingState>({ status: 'closed' });
  const request = useRef<AbortController | null>(null);
  const startedRoom = useRef<string | null>(null);
  const connection = useRef<ReturnType<typeof connectRoom> | null>(null);
  const context = useRef<ConversationContext | null>(null);

  const close = useCallback(() => {
    request.current?.abort();
    request.current = null;
    startedRoom.current = null;
    context.current = null;

    setState({ status: 'closed' });
  }, []);

  const fail = useCallback((reason: DrawingFailure) => {
    close();
    setState({ status: 'error', reason });
  }, [close]);

  const start = useCallback(async () => {
    close();

    const attempt = new AbortController();
    request.current = attempt;
    setState({ status: 'checking-room' });
    let failure: DrawingFailure = 'room-unavailable';

    try {
      const rooms = connection.current;
      const roomId = await rooms?.getCurrentRoom(attempt.signal);
      if (attempt.signal.aborted) return;

      if (!rooms || !roomId) {
        fail('room-unavailable');
        return;
      }

      startedRoom.current = roomId;
      failure = 'settings-unavailable';
      setState({ status: 'checking-key' });

      const configured = await isKeyConfigured();
      if (attempt.signal.aborted) return;

      if (!configured) {
        setState({ status: 'needs-key' });
        return;
      }

      failure = 'conversation-unavailable';
      setState({ status: 'reading-conversation' });

      const result = await readLatestConversation(attempt.signal);
      if (attempt.signal.aborted) return;

      if (!result.ok) {
        if (result.reason === 'empty') fail('conversation-empty');
        else if (result.reason === 'latest-timeout') fail('latest-timeout');
        else fail('conversation-unavailable');
        return;
      }

      const currentRoom = await rooms.getCurrentRoom(attempt.signal);
      if (attempt.signal.aborted) return;

      if (!currentRoom) {
        fail('room-unavailable');
        return;
      }

      if (currentRoom !== roomId) {
        close();
        return;
      }

      context.current = result.context;
      setState({ status: 'ready' });
    } catch {
      if (attempt.signal.aborted) return;

      fail(failure);
    }
  }, [close, fail]);

  const openSettings = useCallback(async () => {
    const attempt = request.current;

    try {
      await openKeySettings();
    } catch {
      if (attempt && !attempt.signal.aborted) fail('settings-unavailable');
    }
  }, [fail]);

  useEffect(() => {
    const rooms = connectRoom(roomId => {
      if (startedRoom.current && startedRoom.current !== roomId) close();
    });
    connection.current = rooms;

    // 뒤로 가기로 페이지가 복원돼도 이전 게임을 이어가지 않는다.
    window.addEventListener('pagehide', close);

    return () => {
      window.removeEventListener('pagehide', close);

      request.current?.abort();
      request.current = null;
      startedRoom.current = null;
      connection.current = null;
      context.current = null;

      rooms.dispose();
    };
  }, [close]);

  useEffect(() => {
    if (state.status !== 'error') return;

    const timeout = setTimeout(() => {
      setState(current => current === state ? { status: 'closed' } : current);
    }, 6000);

    return () => clearTimeout(timeout);
  }, [state]);

  return { state, start, close, openSettings };
}
