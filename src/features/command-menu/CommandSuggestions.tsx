import { commands, type Command } from './commands';
import { CommandList } from './CommandList';
import { useCommandMenu } from './useCommandMenu';

type CommandSuggestionsProps = { onExecute: (command: Command) => void; commandColor: string };

export function CommandSuggestions({ onExecute, commandColor }: CommandSuggestionsProps) {
  const { menu, execute } = useCommandMenu(onExecute, commandColor);

  if (!menu) return null;

  return (
    <div style={{ position: 'fixed', ...menu.layout, transform: 'translateY(-100%)' }}>
      <CommandList commands={commands} selected={menu.selected} onExecute={execute} />
    </div>
  );
}
