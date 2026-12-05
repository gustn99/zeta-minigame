import { useLayoutEffect, useRef } from 'react';

export function useDrawingOverlay(open: boolean) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;

    const previousFocus = document.activeElement;
    const roots = [document.documentElement, document.body];
    const previous = roots.map(root => ({
      root,
      overflow: root.style.getPropertyValue('overflow'),
      overflowPriority: root.style.getPropertyPriority('overflow'),
      overscroll: root.style.getPropertyValue('overscroll-behavior'),
      overscrollPriority: root.style.getPropertyPriority('overscroll-behavior'),
    }));

    // 사용자 스크롤을 막되 최신 대화로 이동하는 기존 코드는 계속 동작하게 한다.
    for (const root of roots) {
      root.style.setProperty('overflow', 'hidden', 'important');
      root.style.setProperty('overscroll-behavior', 'none', 'important');
    }

    function blockBackgroundScroll(event: WheelEvent) {
      const area = element?.querySelector<HTMLElement>('[data-drawing-scroll]');
      const target = event.composedPath()[0];
      const inside = target instanceof Node && area?.contains(target);
      const canScroll = area && (event.deltaY < 0 ? area.scrollTop > 0
        : area.scrollTop + area.clientHeight < area.scrollHeight);

      if (!inside || !canScroll) event.preventDefault();
    }

    function blockBackgroundKeys(event: KeyboardEvent) {
      const forward = ['ArrowDown', 'PageDown', 'End', ' '].includes(event.key);
      const backward = ['ArrowUp', 'PageUp', 'Home'].includes(event.key);
      if (!forward && !backward) return;

      const target = event.composedPath()[0];
      if (event.key === ' ' && target instanceof HTMLElement && target.closest('button, a')) return;

      const area = element?.querySelector<HTMLElement>('[data-drawing-scroll]');
      const inside = target instanceof Node && area?.contains(target);
      const canScroll = area && (backward ? area.scrollTop > 0
        : area.scrollTop + area.clientHeight < area.scrollHeight);
      if (!inside || !canScroll) event.preventDefault();
    }

    element.addEventListener('wheel', blockBackgroundScroll, { passive: false });
    element.addEventListener('keydown', blockBackgroundKeys);
    element.showModal();
    element.focus({ preventScroll: true });

    return () => {
      element.removeEventListener('wheel', blockBackgroundScroll);
      element.removeEventListener('keydown', blockBackgroundKeys);
      if (element.open) element.close();

      for (const { root, overflow, overflowPriority, overscroll, overscrollPriority } of previous) {
        if (overflow) root.style.setProperty('overflow', overflow, overflowPriority);
        else root.style.removeProperty('overflow');

        if (overscroll) root.style.setProperty('overscroll-behavior', overscroll, overscrollPriority);
        else root.style.removeProperty('overscroll-behavior');
      }

      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open]);

  return dialog;
}
