import { commands, type Command } from './commands';
import { CommandList } from './CommandList';
import { useCommandMenu } from './useCommandMenu';

export function CommandSuggestions({ onExecute }: { onExecute: (command: Command) => void }) {
  const { menu, execute } = useCommandMenu(onExecute);

  if (!menu) return null;

  return (
    <div style={{ position: 'fixed', ...menu.layout, transform: 'translateY(-100%)' }}>
      <CommandList commands={commands} selected={menu.selected} onExecute={execute} />
    </div>
  );
}
