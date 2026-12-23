// The open map a tactics match plays, agreed between the room and its pages (the user, 2026-12-23:
// every tactics match, the server's and the conquest's offensive too). The room draws the seed and
// tells it; each side draws the map from it (gen/open/) and compares its print, so that two peers
// never play on different worlds. No DOM, no Node API.
import { opener } from '../gen/registry';
import type { WorldDef } from '../world';

/** Why a page stops when its open map did not come: never another map in its place. */
export const MAP_LOST = 'The map did not load: check your connection and try again';
/** Why a page and a room part when they do not draw the same map: one of them is of another version. */
export const OTHER_WORLD =
  'This page and the server do not play the same version: reload the page and try again';

/** Seeds drawn before giving up: a seed gives none only when all its tries fail (gen/open/index.ts). */
const DRAWS = 8;

/** `v` as the seed of an open map, from the network or an address: a whole number of 32 bits, else none. */
export const seedFrom = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 2 ** 32 ? v : undefined;

/** The open map of `map` from `seed`; throws MAP_LOST without the generators' chunk or a map from it. */
export const openMap = (map: string, seed: number): WorldDef => {
  const def = opener()?.(map, seed);
  if (!def) {
    throw new Error(MAP_LOST);
  }
  return def;
};

/** A new match's seed, one that gives a map: `asked` when it does. The generators must be in. */
export const drawSeed = (map: string, asked?: number, random = Math.random): number => {
  for (let k = 0; k < DRAWS; k++) {
    const seed = k || asked === undefined ? Math.floor(random() * 2 ** 31) : asked;
    if (opener()?.(map, seed)) {
      return seed;
    }
  }
  throw new Error(MAP_LOST);
};

const prints = new WeakMap<WorldDef, number>();

/**
 * The print of a definition, 32 bits: every number of it to the millimetre (two browsers may differ
 * in a square root's last bit), its texts and its shape. The same print, the same world.
 */
export const printOf = (def: WorldDef): number => {
  let h = prints.get(def);
  if (h === undefined) {
    // What it was made from (`of`) is told by the rest.
    const text = JSON.stringify(def, (key, v: unknown) =>
      key === 'of' ? undefined : typeof v === 'number' ? Math.round(v * 1000) : v,
    );
    // FNV-1a.
    h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    }
    h >>>= 0;
    prints.set(def, h);
  }
  return h;
};
