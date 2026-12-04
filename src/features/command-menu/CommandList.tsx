import type { Command } from './commands';

type CommandListProps = { commands: readonly Command[]; selected: number; onExecute: (index: number) => void };

export function CommandList({ commands, selected, onExecute }: CommandListProps) {
  return (
    <section aria-label="미니게임 명령어" className="rounded-16 bg-surface-raised p-1 text-content-primary elevation-command-menu">
      <ul role="listbox" aria-label="명령어 목록" className="space-y-1">
        {commands.map((command, index) => (
          <li key={command.id} role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={selected === index}
              tabIndex={-1}
              onPointerDown={event => event.preventDefault()}
              onClick={() => onExecute(index)}
              className={`pointer-events-auto flex w-full items-center gap-3 rounded-16 px-2 py-2 text-left hover:bg-surface-hover ${selected === index ? 'bg-surface-hover' : ''}`}
            >
              <svg aria-hidden="true" className="size-5 shrink-0 text-content-muted" viewBox="0 0 24 24" fill="none">
                <rect x="6" y="3" width="12" height="18" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M9 8h6m-6 4h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>

              <span className="min-w-0">
                <span className="block text-body font-medium">{command.name}</span>
                <span className="mt-1 block text-caption text-content-muted">{command.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <p role="status" className="sr-only">
        {selected >= 0 ? `${commands[selected].name} 선택됨. Enter로 실행합니다.` : '위아래 방향키로 명령어를 선택할 수 있습니다.'}
      </p>
    </section>
  );
}
