// Kazehime's model comes in a chunk of its own (kaze.ts), loaded for her fight alone: a match waits for
// loadKaze() before she can be seen, then runs kazeKit.steps() behind its loading screen.
import type { Kaze } from './kaze';

/** Her model, once loadKaze() is done; empty before. */
export const kazeKit = {} as Partial<Kaze>;

let loading: Promise<void> | undefined;

/** Loads her chunk, once: every call after the first gets the same promise. */
export const loadKaze = (): Promise<void> =>
  (loading ??= import('./kaze').then(m => void Object.assign(kazeKit, m.kaze)));
