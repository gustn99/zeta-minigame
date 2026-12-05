import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';

import type { PaperPlacement } from './createPaperPile';
import { getPaperLayout } from './getPaperLayout';
import { clearPaperInteraction, trackPaper } from './paperInteraction';

export function usePaperSelection(pile: readonly PaperPlacement[], selectedId: string | null, onSelect: (id: string) => void) {
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const locked = useRef(false);
  const [interaction, setInteraction] = useState(clearPaperInteraction);
  const current = useRef(interaction);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const layout = useMemo(() => getPaperLayout(pile, size.width, size.height), [pile, size]);

  const cancel = useCallback(() => {
    const pointerId = pointer.current;
    pointer.current = null;
    current.current = clearPaperInteraction();
    setInteraction(current.current);

    if (pointerId !== null && stage.current?.hasPointerCapture(pointerId)) stage.current.releasePointerCapture(pointerId);
  }, []);

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;

    const measure = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('blur', cancel);
      const pointerId = pointer.current;
      pointer.current = null;
      if (pointerId !== null && stage.current?.hasPointerCapture(pointerId)) stage.current.releasePointerCapture(pointerId);
    };
  }, [cancel]);

  const track = (event: PointerEvent<HTMLDivElement>, pressed: boolean) => {
    const element = stage.current;
    if (!element) return;

    const bounds = element.getBoundingClientRect();
    // 포인터 캡처 중에도 회전·확대·주변 밀림이 적용된 실제 종이 면을 찾는다.
    const root = element.getRootNode() as ShadowRoot;
    const hit = root.elementFromPoint(event.clientX, event.clientY);
    const choice = hit?.closest<HTMLButtonElement>('button[data-paper-id]');
    const targetId = choice && element.contains(choice) && !choice.disabled ? choice.dataset.paperId ?? null : null;

    current.current = trackPaper(layout, current.current, { x: event.clientX - bounds.left, y: event.clientY - bounds.top }, pressed, targetId);
    setInteraction(current.current);
  };

  const begin = (event: PointerEvent<HTMLDivElement>) => {
    if (selectedId !== null || locked.current || pointer.current !== null || !event.isPrimary || event.button !== 0) return;

    event.preventDefault();
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    track(event, true);
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (selectedId !== null || locked.current || !event.isPrimary) return;
    if (pointer.current !== null && pointer.current !== event.pointerId) return;

    track(event, pointer.current !== null);
  };

  const select = (id: string) => {
    if (selectedId !== null || locked.current) return;

    locked.current = true;
    cancel();
    onSelect(id);
    navigator.vibrate?.(15);
  };

  const finish = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== event.pointerId || locked.current || selectedId !== null) return;

    // 프로토타입처럼 마지막 이동에서 고른 대상을 펼친다.
    const id = current.current.targetId;
    if (id) select(id);
    else cancel();
  };

  const interrupt = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current === event.pointerId) cancel();
  };

  const leave = () => {
    if (pointer.current === null) cancel();
  };

  const choose = (id: string) => {
    if (pointer.current === null) select(id);
  };

  return { stage, layout, interaction, begin, move, finish, interrupt, leave, choose };
}
