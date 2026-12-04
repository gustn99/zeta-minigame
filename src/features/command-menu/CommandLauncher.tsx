import { useCallback, useState } from 'react';

import { LotDrawing } from '../lot-drawing/LotDrawing';

import type { Command } from './commands';
import { CommandSuggestions } from './CommandSuggestions';

export function CommandLauncher() {
  const [drawingOpen, setDrawingOpen] = useState(false);

  const execute = useCallback((command: Command) => {
    if (command.id === 'lot-drawing') setDrawingOpen(true);
  }, []);

  return (
    <>
      <CommandSuggestions onExecute={execute} />
      {drawingOpen && <LotDrawing onClose={() => setDrawingOpen(false)} />}
    </>
  );
}
