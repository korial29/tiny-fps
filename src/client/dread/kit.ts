// The Dreadnought's model comes in a chunk of its own (dread.ts), loaded for its fight alone: a match waits
// for loadDread() before it can be seen, then runs dreadKit.steps() behind its loading screen.
import type { Dread } from './dread';

/** Its model, once loadDread() is done; empty before. */
export const dreadKit = {} as Partial<Dread>;

let loading: Promise<void> | undefined;

/** Loads its chunk, once: every call after the first gets the same promise. */
export const loadDread = (): Promise<void> =>
  (loading ??= import('./dread').then(m => void Object.assign(dreadKit, m.dread)));
