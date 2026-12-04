import { useCallback, useEffect, useRef, useState } from 'react';

import { commands, type Command } from './commands';
import { connectComposer } from './connectComposer';
import { getMenuLayout, type MenuLayout } from './getMenuLayout';

type MenuState = { layout: MenuLayout; selected: number };

export function useCommandMenu(onExecute: (command: Command) => void) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const current = useRef<MenuState | null>(null);
  const composer = useRef<ReturnType<typeof connectComposer> | null>(null);

  const execute = useCallback((index: number) => {
    const command = commands[index];
    if (!current.current || !command || !composer.current?.consumeDraft()) return;

    onExecute(command);
  }, [onExecute]);

  useEffect(() => {
    let previousText = '';
    let dismissedText: string | null = null;

    function update(next: MenuState | null) {
      current.current = next;
      setMenu(next);
    }

    const connection = connectComposer({
      onChange(snapshot) {
        const text = snapshot?.text ?? '';
        const changed = text !== previousText;
        previousText = text;

        if (changed) dismissedText = null;

        const layout = getMenuLayout(snapshot);
        if (!layout || text === dismissedText) {
          update(null);
          return;
        }

        const selected = changed || !current.current
          ? commands.findIndex(command => command.name === text)
          : current.current.selected;

        update({ layout, selected });
      },
      onKeyDown(event) {
        const active = current.current;
        if (!active) return false;

        if (event.key === 'Escape') {
          dismissedText = previousText;
          update(null);
          return true;
        }

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          const direction = event.key === 'ArrowDown' ? 1 : -1;
          let selected: number;

          if (active.selected < 0) {
            selected = direction > 0 ? 0 : commands.length - 1;
          } else {
            selected = (active.selected + direction + commands.length) % commands.length;
          }

          update({ ...active, selected });
          return true;
        }

        if (event.key !== 'Enter' || active.selected < 0) return false;

        execute(active.selected);
        return true;
      },
    });
    composer.current = connection;

    return () => {
      connection.dispose();
      composer.current = null;
      current.current = null;
    };
  }, [execute]);

  return { menu, execute };
}
