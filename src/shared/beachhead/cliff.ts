// The landing's cliffs (the user, 2026-12-22: "put the bunkers much higher, on cliffs, with a
// platforming game on the cliff's rocks to climb up to the summit"): the rock's faces, from the
// beach's back up to the bunkers' lip. The relief has no slope limit (a body walks up any ground),
// so the rock is boxes (climb.ts) and the relief jumps up inside them (ground.ts); the scenery
// (client/beachhead/cliff.ts) draws the faces from the same numbers. No Math.sin nor Math.cos: host
// and clients build the same boxes. No DOM, no Node API.
import { noise } from '../maths/noise';
import { BUNKERS, FRAME } from './frame';

const sm = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

/**
 * Four walls of rock one over the other, each `tops[k]` m high at its top, a ledge between two: a
 * wall is higher than the best a marine reaches (a double jump and a grab: 4.5 m), so only the
 * climbs (climb.ts) go up it. Their faces' x: `head` on the headlands under the bunkers, steep (10.7 m
 * back over 24 m of height: 66°), the lip 2.3 m before the gun's pivot, which looks down over it, `bay` in the three bays between them, 7.5 m back at the lip, where
 * the ledges are 4.7 m deep for the climbs. On the headlands the ledges climb `swell` m over
 * `tops`, so that no level line runs across the whole rock. A bay starts `near[k][0]` m along z from a bunker's middle and has its whole
 * depth at `near[k][1]`; the end ones close toward the beach's ends over `end` (z of the start, of
 * the whole depth). Off the bays the faces wander `rough` m; a ledge is at least `least` m deep.
 */
export const CLIFF = {
  tops: [10.9, 17, 23, 29],
  head: [88, 90, 93.2, 98.7],
  bay: [90, 94.7, 99.3, 104],
  swell: [2.4, 1.8, 1, 0],
  near: [
    [5.5, 11],
    [5.5, 11],
    [5.5, 11],
    [9.5, 15],
  ],
  end: [2, 7],
  rough: 2.6,
  least: 0.9,
};
/** The cliffs' walls: how many. */
export const WALLS = CLIFF.tops.length;
/** The cliffs' lip: the clifftop's height at its edge. */
export const LIP_Y = CLIFF.tops[WALLS - 1];

/** How far into a bay (0 on a headland, 1 in the bay) wall `k` is at z. */
const bay = (z: number, k: number): number => {
  const [d0, d1] = CLIFF.near[k];
  const [e0, e1] = CLIFF.end;
  let w = sm((z - e0) / (e1 - e0)) * sm((FRAME.wide - z - e0) / (e1 - e0));
  for (const [, bz] of BUNKERS) {
    w *= sm((Math.abs(z - bz) - d0) / (d1 - d0));
  }
  return w;
};

/** The x of wall `k`'s face at z (0 the lowest). */
export const face = (z: number, k: number): number => {
  const w = bay(z, k);
  const [a, b] = [CLIFF.head[k], CLIFF.bay[k]];
  // The top wall holds the bunkers' lip: half the wandering.
  const r = CLIFF.rough * (k === WALLS - 1 ? 0.2 : 1);
  const x = a + (b - a) * w + r * (1 - w) * (noise(z / 4.5, 9.5 + 4 * k, 181) - 0.5);
  // The top wall comes forward first beside a bunker: the ones under it stay in front of it.
  return k === WALLS - 1 ? x : Math.min(x, face(z, k + 1) - CLIFF.least);
};
/** The top of wall `k` at z: the height of the ledge over it. */
export const topOf = (z: number, k: number): number =>
  CLIFF.tops[k] + CLIFF.swell[k] * (1 - bay(z, k)) * (0.6 + 0.8 * noise(z / 7, 3.5 + 5 * k, 189));
/** The x of the cliffs' foot and of their lip at z. */
export const footX = (z: number): number => face(z, 0);
export const lipX = (z: number): number => face(z, WALLS - 1);
/** Whether (x, z) is on the rock, `m` m round it: nothing grows there and no shell falls. */
export const onRock = (x: number, z: number, m = 0): boolean =>
  x > footX(z) - m && x < lipX(z) + 3 + m;
