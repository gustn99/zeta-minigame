import type { ComposerSnapshot } from '../../integrations/zeta/composer';

export type MenuLayout = { left: number; top: number; width: number };

const EDGE_MARGIN = 8;
const COMPOSER_GAP = 8;

export function getMenuLayout(snapshot: ComposerSnapshot | null): MenuLayout | null {
  if (!snapshot?.available || !snapshot.text.startsWith('/')) return null;

  const { bounds, viewport } = snapshot;
  const right = viewport.left + viewport.width;
  const bottom = viewport.top + viewport.height;

  if (bounds.top >= bottom || bounds.top + bounds.height <= viewport.top
    || bounds.left >= right || bounds.left + bounds.width <= viewport.left) return null;

  const width = Math.min(bounds.width, viewport.width - EDGE_MARGIN * 2);
  if (width <= 0) return null;

  return {
    left: Math.max(viewport.left + EDGE_MARGIN, Math.min(bounds.left, right - width - EDGE_MARGIN)),
    top: bounds.top - COMPOSER_GAP,
    width,
  };
}
