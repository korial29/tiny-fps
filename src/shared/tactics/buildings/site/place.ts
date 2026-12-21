// A building moved onto a generated Highline (data.ts): its pivot's place and its quarter turns,
// and the local points, normals and boxes of Highline's frame where that puts them. Pure, no DOM.
import type { Box } from '../data';
import { FORMS, PIVOTS } from './data';
import type { Form } from './data';

type Vec3 = [number, number, number];

/**
 * A building moved: its pivot's place in the map, the quarter turns (yaw, 0 to 3) about it, and
 * its form (data.ts FORMS, by index).
 */
export interface Placed {
  at: Vec3;
  turn: number;
  form: number;
}

/**
 * The three buildings of a generated Highline, in POINTS' order (A, B, C); the pick-ups and racks
 * moved out of their way (`moves`: from, to; lot 2 moved Highline's pack from under C so); the props
 * they take the place of with their twins, by index in the map's brushes (`cleared`).
 */
export interface Site {
  placed: [a: Placed, b: Placed, c: Placed];
  moves: [from: Vec3, to: Vec3][];
  cleared: number[];
  /** On a map with relief (relief.ts), the slab each stands on, in POINTS' order: B's a deck across the rille. */
  slabs?: Box[];
  /** On a map with a sea (relief.ts): B's slab a concrete plinth as A's and C's, no rille to deck. */
  plinths?: true;
  /** On a map with a sea, the steps round the slabs down to the sand (relief.ts Slab.steps). */
  steps?: Box[];
  /**
   * The points standing bare, no building on them, by index (Seraphfall's partial sites, the main
   * session, 2026-12-20: where B finds no room, A and C stand and B is a bare point, its bonus off;
   * its `placed` is the bare spot, at the floor). On a map with a sea (Landfall, the main session,
   * 2026-12-20) any one of the three, the two that fit standing.
   */
  bare?: number[];
}

/** Building `i`'s form where `p` puts it. */
export const formOf = (i: number, p: Placed): Form => FORMS[i][p.form];

const turned = (turn: number) => {
  const a = (turn * Math.PI) / 2;
  return [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
};

/** A local point of building `i` (Highline's frame) where `p` puts it. */
export const placeAt = (i: number, p: Placed, [x, y, z]: readonly number[]): Vec3 => {
  const o = PIVOTS[i];
  const [dx, dz] = [x - o[0], z - o[2]];
  const [c, s] = turned(p.turn);
  return [p.at[0] + dx * c + dz * s, p.at[1] + y - o[1], p.at[2] - dx * s + dz * c];
};

/** A local direction (a normal) turned as `p` turns. */
export const turnBy = (p: Placed, [x, y, z]: readonly number[]): Vec3 => {
  const [c, s] = turned(p.turn);
  return [x * c + z * s, y, -x * s + z * c];
};

/** A local box of building `i` where `p` puts it, still along the axes. */
export const boxAt = (i: number, p: Placed, [lo, hi]: Box): Box => {
  const [a, b] = [placeAt(i, p, lo), placeAt(i, p, hi)];
  return [
    [Math.min(a[0], b[0]), a[1], Math.min(a[2], b[2])],
    [Math.max(a[0], b[0]), b[1], Math.max(a[2], b[2])],
  ];
};

/** Building `i`'s envelope grown by `m` metres a side (-x, +x, -z, +z of its own frame), where `p` puts it. */
export const grown = (i: number, p: Placed, m: readonly number[] = [0, 0, 0, 0]): Box => {
  const [lo, hi] = formOf(i, p).env;
  return boxAt(i, p, [
    [lo[0] - m[0], lo[1], lo[2] - m[2]],
    [hi[0] + m[1], hi[1], hi[2] + m[3]],
  ]);
};

/** Point `i`'s middle where its building stands. */
export const pointOf = (i: number, p: Placed): Vec3 => [
  p.at[0],
  p.at[1] + formOf(i, p).up,
  p.at[2],
];
