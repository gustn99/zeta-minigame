import { useLayoutEffect, useRef } from 'react';

export function usePaperText(content: string | undefined, unfolded: boolean, displayScale: number) {
  const area = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = area.current;
    const contents = text.current;
    if (!unfolded || !element || !contents) return;

    const fit = () => {
      const style = getComputedStyle(element);
      const maximum = Number.parseFloat(style.getPropertyValue('--text-paper-result-max')) || 32;
      const preferred = Math.min(maximum, Number.parseFloat(style.getPropertyValue('--text-paper-result')) || 28);
      const minimum = Math.min(preferred, Number.parseFloat(style.getPropertyValue('--text-paper-result-min')) || 18);
      const availableHeight = element.clientHeight - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom);

      for (let size = preferred; size >= minimum; size--) {
        element.style.setProperty('--paper-result-font-size', `${size}px`);
        if (contents.scrollHeight <= availableHeight && contents.scrollWidth <= contents.clientWidth) break;
      }
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    observer.observe(contents);
    return () => observer.disconnect();
  }, [content, unfolded, displayScale]);

  return { area, text };
}
