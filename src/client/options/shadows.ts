// The sun's shadows (2026-12-28): the Options tab's Shadows list, kept for the next visit; Fine
// by default (the user, 2026-12-29; render/cascade/levels.ts). `?shadows=standard|fine` forces one for the visit, not kept.
import { SHADOW_DEFAULT, SHADOW_LEVELS } from '../render/cascade/levels';
import type { ShadowLevel } from '../render/cascade/levels';

const STORE = 'tiny-fps:shadows';

const isLevel = (v: string | null): v is ShadowLevel =>
  (SHADOW_LEVELS as readonly (string | null)[]).includes(v);

/** Storage throws when blocked, or is absent: none then. */
const stored = () => {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
};

/** The visit's forced level (?shadows=), then the kept one, else SHADOW_DEFAULT. */
const first = (): ShadowLevel => {
  const v = new URLSearchParams(globalThis.location?.search).get('shadows');
  const kept = stored();
  return isLevel(v) ? v : isLevel(kept) ? kept : SHADOW_DEFAULT;
};

let current = first();
const watchers = new Set<(level: ShadowLevel) => void>();

/** The level drawn. */
export const shadows = () => current;

/** Sets the level, keeps the choice and tells the watchers; a name not in SHADOW_LEVELS is ignored. */
export const setShadows = (next: ShadowLevel) => {
  if (!isLevel(next)) {
    return;
  }
  current = next;
  try {
    localStorage.setItem(STORE, next);
  } catch {
    // Not kept.
  }
  watchers.forEach(w => w(next));
};

/** Calls `watch` on every change; returns the way to stop. */
export const onShadows = (watch: (level: ShadowLevel) => void) => {
  watchers.add(watch);
  return () => void watchers.delete(watch);
};
