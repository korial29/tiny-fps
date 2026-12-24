// The weapons' and vehicles' drawing code (a melee hit's scars and blood, the wrecks' debris and
// smoke, ...) comes in a chunk of its own (weapons.ts), loaded on demand right after the menu's
// first picture, as the classes' models are (classes/kit.ts): the page's first paint does without
// it (the user, 2026-12-07). The code in the entry reaches it through `arms`, filled when the chunk
// is in: a match or a portrait waits for loadWeapons() first.
import type { Weapons } from './weapons';

/** The weapons' and vehicles' drawing code, once loadWeapons() is done; empty before. */
export const arms = {} as Weapons;

let loading: Promise<void> | undefined;

/** Fills `arms` with the weapons' code: the tests' setup does it at once (test/weapons.ts). */
export const fillWeapons = (w: Weapons) => {
  Object.assign(arms, w);
  loading ??= Promise.resolve();
};

/** Loads the weapons' chunk, once: every call after the first gets the same promise. */
export const loadWeapons = (): Promise<void> =>
  (loading ??= import('./weapons').then(m => fillWeapons(m.weapons)));

/** Whether `arms` is filled. */
export const weaponsReady = () => 'createMelee' in arms;

/** Runs `then` with the weapons' code in: at once when it is, else once its chunk is; `lost` when it does not load. */
export const withWeapons = (then: () => void, lost?: () => void) => {
  if (weaponsReady()) {
    then();
  } else {
    void loadWeapons().then(then, lost);
  }
};
