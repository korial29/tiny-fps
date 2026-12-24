// The classes' models (the ninja's, the xeno's and the Hunter's pieces built once, and the
// code that poses them each frame) come in a chunk of their own (classes.ts), loaded on demand
// right after the menu's first picture: the page's first paint does without them (the user,
// 2026-12-07). The code in the entry reaches them
// through `kit`, filled when the chunk is in: a match or a portrait waits for loadClasses() first.
import type { Classes } from './classes';

/** The classes' models, once loadClasses() is done; empty before. */
export const kit = {} as Classes;

let loading: Promise<void> | undefined;

/** Fills `kit` with the classes' models: the tests' setup does it at once (test/classes.ts). */
export const fillClasses = (c: Classes) => {
  Object.assign(kit, c);
  loading ??= Promise.resolve();
};

/** Loads the classes' chunk, once: every call after the first gets the same promise. */
export const loadClasses = (): Promise<void> =>
  (loading ??= import('./classes').then(m => fillClasses(m.classes)));

/** Whether `kit` is filled. */
export const classesReady = () => 'ninja' in kit;

/** Runs `then` with the classes' models in: at once when they are, else once their chunk is; `lost` when it does not load. */
export const withClasses = (then: () => void, lost?: () => void) => {
  if (classesReady()) {
    then();
  } else {
    void loadClasses().then(then, lost);
  }
};
