// The points of each side's camp in capture the flag: CAMP_RING metres from its flag, on its own
// half, where a body fits and from where a bot can walk to the bases (deathmatch/havens.ts).
import { havensOf, unseen } from '../deathmatch/havens';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { CAMP_CLEAR, CAMP_RING } from './data';

type Vec3 = [number, number, number];

const cache = new WeakMap<World, Vec3[][]>();

const flat = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** The points of each team's camp: its spawns alone on a map too small to have any. */
export const campsOf = (w: World): Vec3[][] => {
  let camps = cache.get(w);
  if (!camps) {
    const [least, most] = CAMP_RING;
    camps =
      w.def.camps ??
      w.def.teams.map((t, k) => {
        const foe = w.def.teams[1 - k].base;
        const ring = havensOf(w).filter(p => {
          const d = flat(p, t.base);
          return d >= least && d <= most && d < flat(p, foe);
        });
        return ring.length ? ring : t.spawns.map(([x, y, z]): Vec3 => [x, y, z]);
      });
    cache.set(w, camps);
  }
  return camps;
};

/**
 * Where a player of `team` put down comes back: a point of his camp drawn from `salt`, clear of his
 * `foes` (CAMP_CLEAR) and seen by none; else the one farthest from them.
 */
export const campFor = (
  w: World,
  team: number,
  foes: readonly PlayerState[],
  salt: readonly [number, number],
): Vec3 => {
  const all = campsOf(w)[team].map(at => ({
    at,
    near: Math.min(...foes.map(f => Math.hypot(f.x - at[0], f.z - at[2]))),
  }));
  for (const clear of CAMP_CLEAR) {
    const list = all.filter(h => h.near >= clear);
    const at = unseen(w, foes, list, salt);
    if (at) {
      return at;
    }
  }
  return all.reduce((best, h) => (h.near > best.near ? h : best)).at;
};
