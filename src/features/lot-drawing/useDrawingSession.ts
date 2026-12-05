import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { connectRoom } from '../../integrations/zeta/roomMessaging';
import { isKeyConfigured, openKeySettings } from '../api-key/connection';

import { readLatestConversation } from './context/readLatestConversation';
import type { DrawingConfiguration, GenerationFailure } from './generation/configuration';
import { getConfigurationSource } from './generation/configurationSource';
import { createPaperPile, type PaperPlacement } from './createPaperPile';
import { assignLots, type DrawingResult } from './assignLots';

export type DrawingFailure = 'room-unavailable' | 'latest-timeout' | 'conversation-unavailable' | 'conversation-empty'
  | 'settings-unavailable' | Exclude<GenerationFailure, 'key-missing' | 'key-invalid' | 'api-forbidden'>;

export type DrawingState =
  | { status: 'closed' | 'checking-room' | 'checking-key' | 'reading-conversation' | 'generating' }
  | { status: 'needs-key'; reason: 'missing' | 'invalid' | 'forbidden' }
  | { status: 'ready'; game: DrawingConfiguration; pile: PaperPlacement[]; selectedLotId: string | null; result: DrawingResult | null }
  | { status: 'error'; reason: DrawingFailure };

export function useDrawingSession() {
  const [state, setState] = useState<DrawingState>({ status: 'closed' });
  const request = useRef<AbortController | null>(null);
  const startedRoom = useRef<string | null>(null);
  const connection = useRef<ReturnType<typeof connectRoom> | null>(null);

  const close = useCallback(() => {
    request.current?.abort();
    request.current = null;
    startedRoom.current = null;

    setState({ status: 'closed' });
  }, []);

  const fail = useCallback((reason: DrawingFailure) => {
    request.current?.abort();
    request.current = null;

    setState({ status: 'error', reason });
  }, []);

  const start = useCallback(async () => {
    close();

    const attempt = new AbortController();
    request.current = attempt;
    flushSync(() => setState({ status: 'checking-room' }));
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

      const configurationSource = await getConfigurationSource();
      if (attempt.signal.aborted) return;

      if (configurationSource.requiresApiKey) {
        failure = 'settings-unavailable';
        setState({ status: 'checking-key' });

        const configured = await isKeyConfigured();
        if (attempt.signal.aborted) return;

        if (!configured) {
          setState({ status: 'needs-key', reason: 'missing' });
          return;
        }
      }

      let conversation = '';

      if (configurationSource.requiresConversation) {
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

        conversation = result.context.text;
      }

      failure = 'room-unavailable';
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

      failure = 'api-unavailable';
      setState({ status: 'generating' });

      const generated = await configurationSource.request(conversation, attempt.signal);
      if (attempt.signal.aborted) return;

      if (!generated.ok) {
        if (generated.diagnostic) console.warn('[제타 제비뽑기] 생성 실패', generated.diagnostic);

        if (generated.reason === 'key-missing') setState({ status: 'needs-key', reason: 'missing' });
        else if (generated.reason === 'key-invalid') setState({ status: 'needs-key', reason: 'invalid' });
        else if (generated.reason === 'api-forbidden') setState({ status: 'needs-key', reason: 'forbidden' });
        else fail(generated.reason);
        return;
      }

      failure = 'room-unavailable';
      const completedRoom = await rooms.getCurrentRoom(attempt.signal);
      if (attempt.signal.aborted) return;

      if (!completedRoom) {
        fail('room-unavailable');
        return;
      }

      if (completedRoom !== roomId) {
        close();
        return;
      }

      const pile = createPaperPile(generated.game.lots.map(lot => lot.id), Math.random);
      setState({ status: 'ready', game: generated.game, pile, selectedLotId: null, result: null });
    } catch {
      if (attempt.signal.aborted) return;

      fail(failure);
    }
  }, [close, fail]);

  const selectLot = useCallback((id: string) => {
    if (state.status !== 'ready' || state.selectedLotId !== null) return;

    const game = state.game;
    // 난수는 React 상태 갱신 함수 밖에서 사용해 재평가로 결과가 바뀌지 않게 한다.
    const result = assignLots(game, id, Math.random);
    if (!result) return;

    setState(current => {
      if (current.status !== 'ready' || current.game !== game || current.selectedLotId !== null) return current;

      return { ...current, selectedLotId: id, result };
    });
  }, [state]);

  const printResult = useCallback(() => {
    if (state.status !== 'ready' || !state.result) return;

    console.info('[제타 제비뽑기] 추첨 결과', state.result);
  }, [state]);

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
      else if (roomId && !startedRoom.current && !request.current) {
        setState(current => current.status === 'error' ? { status: 'closed' } : current);
      }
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

  return { state, start, close, openSettings, selectLot, printResult };
}
