import { useCallback, useEffect, useRef, useState } from 'react';

import { connectRoom } from '../../integrations/zeta/roomMessaging';

export type DrawingState = 'closed' | 'checking-room' | 'ready' | 'room-unavailable';

export function useDrawingSession() {
  const [state, setState] = useState<DrawingState>('closed');
  const request = useRef<AbortController | null>(null);
  const startedRoom = useRef<string | null>(null);
  const connection = useRef<ReturnType<typeof connectRoom> | null>(null);

  const close = useCallback(() => {
    request.current?.abort();
    request.current = null;
    startedRoom.current = null;

    setState('closed');
  }, []);

  const start = useCallback(async () => {
    close();

    const attempt = new AbortController();
    request.current = attempt;
    setState('checking-room');

    try {
      const roomId = await connection.current?.getCurrentRoom(attempt.signal);
      if (attempt.signal.aborted) return;

      if (!roomId) {
        close();
        setState('room-unavailable');
        return;
      }

      startedRoom.current = roomId;
      setState('ready');
    } catch {
      if (attempt.signal.aborted) return;

      close();
      setState('room-unavailable');
    }
  }, [close]);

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

      rooms.dispose();
    };
  }, [close]);

  useEffect(() => {
    if (state !== 'room-unavailable') return;

    const timeout = setTimeout(() => {
      setState(current => current === 'room-unavailable' ? 'closed' : current);
    }, 6000);

    return () => clearTimeout(timeout);
  }, [state]);

  return { state, start, close };
}
