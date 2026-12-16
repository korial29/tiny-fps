// The maps drawn from a seed (the user, 2026-12-16): a simplified variant of a region's map for
// the conquest's lesser territories, the same for the host and every client from the same seed.
// No DOM, no Node API.
import type { WorldDef } from '../world';
import { KEPT, SEEDS } from './data';
import { highlineOf } from './highline';
import { faults } from './validate';

/** The generator of each map key that has one: a seed's map, unchecked, or none. */
const GENERATORS: Record<string, (seed: number) => WorldDef | undefined> = {
  highline: highlineOf,
};

const kept = new Map<string, WorldDef | undefined>();

/**
 * The map of `key` drawn from `seed`: the first of the seeds from it on (SEEDS of them) whose draw
 * passes faults(), the same object at each call while it is kept. None for a key with no
 * generator, or when no seed passes: the hand-made map is played then.
 */
export const generated = (key: string, seed: number): WorldDef | undefined => {
  const gen = Object.hasOwn(GENERATORS, key) ? GENERATORS[key] : undefined;
  if (!gen) {
    return undefined;
  }
  const at = `${key}:${seed >>> 0}`;
  if (kept.has(at)) {
    return kept.get(at);
  }
  let def: WorldDef | undefined;
  for (let k = 0; k < SEEDS && !def; k++) {
    const d = gen((seed + k) >>> 0);
    def = d && !faults(d).length ? d : undefined;
  }
  if (kept.size >= KEPT) {
    kept.delete(kept.keys().next().value!);
  }
  kept.set(at, def);
  return def;
};
