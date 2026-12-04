import { useCallback, useEffect, useRef, useState } from 'react';

import { commands, type Command } from './commands';
import { connectComposer } from '../../integrations/zeta/composer';
import { getMenuLayout, type MenuLayout } from './getMenuLayout';

type MenuState = { layout: MenuLayout; selected: number };

export function useCommandMenu(onExecute: (command: Command) => void, commandColor: string) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const current = useRef<MenuState | null>(null);
  const composer = useRef<ReturnType<typeof connectComposer> | null>(null);

  const run = useCallback((command: Command): boolean => {
    if (!composer.current?.consumeDraft()) return false;

    onExecute(command);
    return true;
  }, [onExecute]);

  const execute = useCallback((index: number) => {
    const command = commands[index];

    if (current.current && command) run(command);
  }, [run]);

  useEffect(() => {
    let previousText = '';
    let dismissedText: string | null = null;

    function update(next: MenuState | null) {
      current.current = next;
      setMenu(next);
    }

    const connection = connectComposer({
      commandColor,
      isCommand: text => commands.some(command => command.name === text),

      onSend(text) {
        const command = commands.find(candidate => candidate.name === text);
        return command ? run(command) : false;
      },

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
  }, [execute, run, commandColor]);

  return { menu, execute };
}
