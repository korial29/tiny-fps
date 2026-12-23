// Where a deathmatch player comes in: away from his enemies and out of their sight, anywhere a body
// can walk to the bases from (survival's lairs) or at either side's spawns.
import { hash } from '../maths/hash';
import { eyeHeight } from '../physics';
import { canStand } from '../physics/collision';
import { lairsOf } from '../survival/lairs';
import type { PlayerState } from '../types';
import { hidden } from '../world';
import type { World } from '../world';

type Vec3 = [number, number, number];

/** Metres from every enemy a player comes in at, the first of these that some hidden haven has. */
const CLEAR = [30, 20, 10];

const cache = new WeakMap<World, Vec3[]>();

/**
 * The points of a world a player may come in at: where a standing body fits. A floor's middle may lie
 * under a low lintel (Seraphfall's collars): the step would push him out of it, into his foes' sight.
 */
export const havensOf = (w: World): Vec3[] => {
  let list = cache.get(w);
  if (!list) {
    const spawns = w.def.teams.flatMap(t => t.spawns.map(([x, y, z]): Vec3 => [x, y, z]));
    list = [...spawns, ...lairsOf(w)].filter(([x, y, z]) => canStand({ x, y, z }, w));
    cache.set(w, list);
  }
  return list;
};

/** The share of the widest room there is that a match's first places keep at least, for some chance in them. */
const WIDE = 0.8;

interface Haven {
  at: Vec3;
  /** Metres to the nearest foe, flat. */
  near: number;
}

const ranked = (w: World, foes: readonly PlayerState[]): Haven[] =>
  havensOf(w).map(at => ({
    at,
    near: Math.min(...foes.map(f => Math.hypot(f.x - at[0], f.z - at[2]))),
  }));

/**
 * A reproducible pick in [0, n) from the room's tick and the player's id (`salt`), so that two rooms
 * fed the same way place their players alike (a benchmark's window must not change scene each run).
 */
const pick = (salt: readonly [number, number], n: number, s: number): number =>
  Math.floor(hash(salt[0], salt[1], s) * n);

/** One of `list` that no foe sees, if there is one, picked from `salt`. */
export const unseen = (
  w: World,
  foes: readonly PlayerState[],
  list: Haven[],
  salt: readonly [number, number],
): Vec3 | undefined => {
  const start = pick(salt, list.length, 1);
  for (let k = 0; k < list.length; k++) {
    const { at } = list[(start + k) % list.length];
    const chest: Vec3 = [at[0], at[1] + 1.2, at[2]];
    if (foes.every(f => hidden(w, [f.x, f.y + eyeHeight(f), f.z], chest))) {
      return at;
    }
  }
  return undefined;
};

/** Where a player put down comes back: anywhere on the map, far from his `foes` and seen by none, else the farthest. */
export const havenFor = (
  w: World,
  foes: readonly PlayerState[],
  salt: readonly [number, number],
): Vec3 => {
  const all = ranked(w, foes);
  for (const clear of CLEAR) {
    const at = unseen(
      w,
      foes,
      all.filter(h => h.near >= clear),
      salt,
    );
    if (at) {
      return at;
    }
  }
  return all.reduce((best, h) => (h.near > best.near ? h : best)).at;
};

/**
 * Where a player starts, the `others` placed already: as far from them as the map allows, so that
 * the match begins with everybody spread over it (the user, 2026-12-03: never two side by side).
 */
export const startFor = (
  w: World,
  others: readonly PlayerState[],
  salt: readonly [number, number],
): Vec3 => {
  const all = ranked(w, others);
  const widest = Math.max(...all.map(h => h.near));
  const list = others.length ? all.filter(h => h.near >= widest * WIDE) : all;
  return unseen(w, others, list, salt) ?? list[pick(salt, list.length, 2)].at;
};
