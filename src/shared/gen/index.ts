// The maps drawn from a seed (the user, 2026-12-16): a simplified variant of a region's map for
// the conquest's lesser territories, the same for the host and every client from the same seed.
// No DOM, no Node API.
import type { WorldDef } from '../world';
import { beachOf } from './beach';
import { KEPT, SEEDS } from './data';
import { highlineOf } from './highline';
import { moonOf } from './moon';
import { seraphOf } from './seraph';
import { extracted, routeOf } from '../vip/route';
import { build } from '../world';
import { faults } from './validate';

/** The generator of each map key that has one: a seed's map, unchecked, or none. */
const GENERATORS: Record<string, (seed: number) => WorldDef | undefined> = {
  highline: highlineOf,
  landfall: beachOf,
  seraphfall: seraphOf,
  tranquility: moonOf,
};

const kept = new Map<string, WorldDef | undefined>();

/**
 * The map of `key` drawn from `seed`: the first of the seeds drawn from it (SEEDS of them) whose draw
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
    // Off a stride of the golden ratio, not seed + 1: a seed that fails never takes its neighbour's map.
    const d = gen((seed + k * 0x9e3779b9) >>> 0);
    def = d && !faults(d).length ? { ...d, routed: true } : undefined;
  }
  if (kept.size >= KEPT) {
    kept.delete(kept.keys().next().value!);
  }
  kept.set(at, def);
  return def;
};

const ways = new WeakMap<WorldDef, boolean>();

/**
 * Whether the nav has a way from the first team's flag stand to the second's, where escort's VIP is
 * out (vip/route.ts), memoised by map: building a world and its nav costs.
 */
export const routed = (def: WorldDef): boolean => {
  let ok = ways.get(def);
  if (ok === undefined) {
    const r = routeOf(build(def));
    ok = extracted(r, r.points.at(-1)!);
    ways.set(def, ok);
  }
  return ok;
};
