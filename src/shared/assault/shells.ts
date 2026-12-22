// Shell fire on the beach (issue #964, docs/ASSAULT.md "Shell fire"): where and when each shell of a
// round falls, drawn from the match's seed so that a run replays, and what its blast takes and how
// hard it throws by the distance. No room here: room/shells.ts fires them.
import { PLAYER_H, TICK_HZ } from '../constants/core';
import { hash } from '../maths/hash';
import { floorAt } from '../physics/collision';
import { ground } from '../relief';
import type { World } from '../world';
import {
  ROUNDS,
  SHELL_APART,
  SHELL_CLEAR,
  SHELL_CORE,
  SHELL_COVER,
  SHELL_COVER_H,
  SHELL_GAP,
  SHELL_HP,
  SHELL_R,
  SHELL_TRIES,
  SHELL_WARN,
} from './data';
import type { AssaultDef } from './types';

/** Ticks a shell is announced before it hits. */
export const WARN_TICKS = Math.round(SHELL_WARN * TICK_HZ);

/** A shell drawn: its spot on the ground (centimetres, as the wire carries it) and the round's tick it hits. */
export interface Shell {
  x: number;
  y: number;
  z: number;
  hit: number;
}

/** The spots a shell keeps SHELL_CLEAR off, [x, z]: each barge lane's grounding point and every spawn. */
export const keepOut = (
  def: AssaultDef,
  spawns: readonly (readonly [number, number, number, ...number[]])[],
): [number, number][] => [
  ...def.barges.map(({ to }): [number, number] => [to[0], to[2]]),
  ...def.rear.map(([x, , z]): [number, number] => [x, z]),
  ...spawns.map(([x, , z]): [number, number] => [x, z]),
];

/** A cover's box on the floor plane, metres. */
export type Cover = readonly [x0: number, z0: number, x1: number, z1: number];

const covers = new WeakMap<World, Cover[]>();

/**
 * The covers a shell keeps SHELL_COVER off: the world's brushes within that of the band that stand on
 * the ground (the relief, else the floor under them) and rise SHELL_COVER_H over it. A hollow of the
 * relief has no brush: AssaultDef.hollows gives those. Worked out once a world.
 */
export const coverBoxes = (w: World, def: AssaultDef): Cover[] => {
  let all = covers.get(w);
  if (!all) {
    const [x0, z0, x1, z1] = def.shells;
    all = w.def.brushes.flatMap(({ min, max }): Cover[] => {
      if (Math.max(x0 - max[0], min[0] - x1, z0 - max[2], min[2] - z1) >= SHELL_COVER) {
        return [];
      }
      const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
      const g = ground(w, x, z);
      const y = Number.isFinite(g) ? g : floorAt(w, x, z, min[1] + 0.05);
      // Nothing under it: it is the ground itself. Over a head: it shelters nobody.
      const stands = Number.isFinite(y) && min[1] < y + PLAYER_H;
      return stands && max[1] >= y + SHELL_COVER_H ? [[min[0], min[2], max[0], max[2]]] : [];
    });
    covers.set(w, all);
  }
  return all;
};

/** Metres from (x, z) to the nearest point of a cover's box, 0 on it. */
export const offCover = ([x0, z0, x1, z1]: Cover, x: number, z: number): number =>
  Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));

/** A metre count to the centimetre, as the wire carries a spot. */
export const cm = (v: number): number => Math.round(v * 100) / 100;

/**
 * The `k`-th shell of a round after the hit at the round's tick `after` (0 for the first): its gap
 * of SHELL_GAP seconds and its spot in AssaultDef.shells, SHELL_CLEAR off `keep` and SHELL_COVER
 * off `cover` (coverBoxes()) and the def's hollows, SHELL_APART off each of `others` announced while it
 * is (their hits under WARN_TICKS apart), from `seed`, the match `game` (Assault.game) and the `round`. Its y is the room's (the ground under it). `spot`
 * false when SHELL_TRIES spots all fall too near: that shell is skipped, its time passes.
 */
export const drawShell = (
  def: AssaultDef,
  keep: readonly [number, number][],
  cover: readonly Cover[],
  seed: number,
  game: number,
  round: number,
  k: number,
  after: number,
  others: readonly Shell[] = [],
): { x: number; z: number; hit: number; spot: boolean } => {
  const at = (game * ROUNDS + round) * 4096 + k;
  const [lo, hi] = SHELL_GAP;
  const hit = after + Math.round((lo + (hi - lo) * hash(at, 0, seed)) * TICK_HZ);
  const beside = others.filter(s => hit - s.hit < WARN_TICKS);
  const [x0, z0, x1, z1] = def.shells;
  for (let i = 0; i < SHELL_TRIES; i++) {
    const x = cm(x0 + (x1 - x0) * hash(at, 1 + 2 * i, seed));
    const z = cm(z0 + (z1 - z0) * hash(at, 2 + 2 * i, seed));
    if (
      keep.every(([px, pz]) => Math.hypot(x - px, z - pz) >= SHELL_CLEAR) &&
      beside.every(s => Math.hypot(x - s.x, z - s.z) >= SHELL_APART) &&
      cover.every(c => offCover(c, x, z) >= SHELL_COVER) &&
      (def.hollows ?? []).every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) >= r + SHELL_COVER)
    ) {
      return { x, z, hit, spot: true };
    }
  }
  return { x: 0, z: 0, hit, spot: false };
};

/** The share of the blast at `d` metres from its burst: 1 within SHELL_CORE, falling in a line to 0 at SHELL_R. */
export const shellShare = (d: number): number =>
  Math.max(0, Math.min(1, (SHELL_R - d) / (SHELL_R - SHELL_CORE)));

/** The health a shell takes at `d` metres from its burst: SHELL_HP by shellShare(), rounded up. */
export const shellHp = (d: number): number => Math.ceil(SHELL_HP * shellShare(d));
