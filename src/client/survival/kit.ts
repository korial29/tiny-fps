// What only survival draws and plays, its crawlers and zombies: in a chunk of its own (survival.ts)
// that no other game loads (the user, 2026-12-13), as the classes' (classes/kit.ts). The code in
// the entry, the classes' and the weapons' chunks reaches it through `brood`, whose every field is
// missing until the chunk is in: each use is guarded, and a match goes on without it.
import type { Brood } from './survival';

/** Survival's code, once loadBrood() is done; empty before, and in every other game. */
export const brood: Partial<Brood> = {};

/** Fills `brood`: the tests' setup does it at once (test/survival.ts). */
export const fillBrood = (b: Partial<Brood>) => {
  Object.assign(brood, b);
};

/** Whether `brood` is filled. */
export const broodReady = () => !!brood.createHorde;

let loading: Promise<void> | undefined;

/** Loads survival's chunk, once: every call gets the same promise, until it fails. */
export const loadBrood = (): Promise<void> =>
  (loading ??= import('./survival').then(
    m => fillBrood(m.brood),
    e => {
      loading = undefined;
      throw e;
    },
  ));

/** Seconds before a failed load is tried again: the first wait, doubled each time, and the longest. */
export const AGAIN = [1, 30] as const;

/**
 * Runs `then` with survival's code in, or once its first load has failed: the match starts without
 * it, crawlers shown as the xenomorphs they play as, and the load is tried again as long as
 * `wanted()`. Chrome keeps a failed import() for the page's life (measured, 2026-12-13): there it
 * takes a reload.
 */
export const withBrood = (then: () => void, wanted: () => boolean, load = loadBrood) => {
  if (broodReady()) {
    then();
    return;
  }
  const again = (wait: number) =>
    setTimeout(() => {
      if (wanted() && !broodReady()) {
        load().catch(() => again(Math.min(2 * wait, AGAIN[1])));
      }
    }, wait * 1000);
  load()
    .catch(() => void again(AGAIN[0]))
    .then(then);
};

/** What `make` makes of `brood`, kept: asked again at each call until the chunk is in. */
export const landed = <T>(make: () => T | undefined) => {
  let made: T | undefined;
  return () => (made ??= make());
};
