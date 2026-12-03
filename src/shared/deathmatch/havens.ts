// Where a deathmatch player comes in: away from his enemies and out of their sight, anywhere a body
// can walk to the bases from (survival's lairs) or at either side's spawns.
import { eyeHeight } from '../physics';
import { lairsOf } from '../survival/lairs';
import type { PlayerState } from '../types';
import { hidden } from '../world';
import type { World } from '../world';

type Vec3 = [number, number, number];

/** Metres from every enemy a player comes in at, the first of these that some hidden haven has. */
const CLEAR = [30, 20, 10];

const cache = new WeakMap<World, Vec3[]>();

/** The points of a world a player may come in at. */
export const havensOf = (w: World): Vec3[] => {
  let list = cache.get(w);
  if (!list) {
    const spawns = w.def.teams.flatMap(t => t.spawns.map(([x, y, z]): Vec3 => [x, y, z]));
    list = [...spawns, ...lairsOf(w)];
    cache.set(w, list);
  }
  return list;
};

/**
 * The haven the `n`th player comes in at: far from every one of `foes` and seen by none, else the
 * farthest. `n` walks the list with a large step so that they spread over the map.
 */
export const havenFor = (w: World, foes: readonly PlayerState[], n: number): Vec3 => {
  const all = havensOf(w).map(at => ({
    at,
    near: Math.min(...foes.map(f => Math.hypot(f.x - at[0], f.z - at[2]))),
  }));
  for (const clear of CLEAR) {
    const far = all.filter(h => h.near >= clear);
    const start = (n * 7919) % Math.max(1, far.length);
    for (let k = 0; k < far.length; k++) {
      const { at } = far[(start + k) % far.length];
      const chest: Vec3 = [at[0], at[1] + 1.2, at[2]];
      if (foes.every(f => hidden(w, [f.x, f.y + eyeHeight(f), f.z], chest))) {
        return at;
      }
    }
  }
  return all.reduce((best, h) => (h.near > best.near ? h : best)).at;
};
