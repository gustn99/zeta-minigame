import { useCallback } from 'react';

import { LotDrawing } from '../lot-drawing/LotDrawing';
import { useDrawingSession } from '../lot-drawing/useDrawingSession';

import type { Command } from './commands';
import { CommandSuggestions } from './CommandSuggestions';

export function CommandLauncher({ commandColor }: { commandColor: string }) {
  const { state, start, close, openSettings, selectLot, confirm } = useDrawingSession();

  const execute = useCallback((command: Command) => {
    if (command.id === 'lot-drawing') void start();
  }, [start]);

  return (
    <>
      <CommandSuggestions onExecute={execute} commandColor={commandColor} />

      <LotDrawing state={state} onClose={close} onOpenSettings={() => void openSettings()} onSelectLot={selectLot} onConfirm={() => void confirm()} />
    </>
  );
}
