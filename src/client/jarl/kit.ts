// The Jarl's model comes in a chunk of its own (jarl.ts), loaded for his fight alone: a match waits
// for loadJarl() before he can be seen, then runs jarlKit.steps() behind its loading screen.
import { loadClasses } from '../classes/kit';
import type { Jarl } from './jarl';

/** His model, once loadJarl() is done; empty before. */
export const jarlKit = {} as Partial<Jarl>;

let loading: Promise<void> | undefined;

/** Loads his chunk and the classes' (his bare face is the Hunter's), once: every call after the first gets the same promise. */
export const loadJarl = (): Promise<void> =>
  (loading ??= Promise.all([import('./jarl'), loadClasses()]).then(
    ([m]) => void Object.assign(jarlKit, m.jarl),
  ));
