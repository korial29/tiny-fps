// Landfall's drawn forest (docs/BEACH.md): how high its mass stands, shared by the sheet the client
// draws (client/jungle/canopy.ts) and the forest's solid (forest.ts crown()), whose boxes stand as
// tall as the trees over them and no taller (the user, 2026-12-07). No DOM, no Node API.
import { noise } from '../maths/noise';
import { MID } from './constants';
import { EDGE, FRAME, HULL } from './frame';
import { sm } from './ground';

/** Where the drawn forest's line ends at each headland's seaward end, x: no forest there. */
export const WEST = 80;
/** The line steps this far back round the wreck's nose, which lies in the trees: a clearing at the end of its furrow. */
export const NOSE = HULL.sections[2][1] + 3 - EDGE.east;

/** How much forest there is along the line where it is at x, 0 to 1: none at the headland's seaward end. */
export const dense = (x: number) => sm((x - WEST) / 30);

/** How far the line steps back round the nose at z, 0 to 1 of NOSE: all of it within 12 m of the centre line. */
export const notch = (z: number) => sm((22 - Math.abs(z - MID)) / 10);

/**
 * How burnt the forest is at (x, z), 0 to 1: a fan round the nose and ahead of it, where the ship
 * ended, burnt out in its middle and ragged at its edge. None on the sand's side of the first
 * trunks. `wide` is its reach: the heat browned the leaves further out than the fire felled the trees.
 */
export const burn = (x: number, z: number, wide = 1.15) => {
  const [u, v] = [(x - HULL.sections[2][1] + 2) / 32, (z - MID) / 26];
  const d = u * u + v * v;
  return d < 3
    ? sm(2.2 * (wide - Math.sqrt(d) - 0.3 * noise(x / 7, z / 7, 6))) *
        sm((x - FRAME.trees + 6) / 10)
    : 0;
};

/** How high the forest's mass stands over the ground, d metres behind the line: a wall of leaves at once, then the crowns. */
export const rise = (d: number) =>
  // Low hills of ferns first (the user, 2026-11-27: no wall of green blocks), then the crowns.
  2.5 * sm(d / 6) + 3 * sm((d - 4) / 10) + 8 * sm((d - 8) / 14) + 0.14 * Math.max(d - 18, 0);

/**
 * The sheet's small lumps at (x, z), d metres behind the line, -0.75 to 0.75: only where the rows
 * are close enough to draw them round (the user, 2026-11-27: rounder hills behind the ferns).
 */
export const lump = (x: number, z: number, d: number) =>
  noise(x / 6, z / 6, 3) - 0.5 + 0.5 * (noise(x / 2.3, z / 2.3, 4) - 0.5) * (1 - sm((d - 6) / 8));

/**
 * The height of the forest's sheet at (x, z), d metres behind the line: over `g`, the ground at the
 * line, `k` its share of forest there (dense()); `low` how far it lies down on `gp`, the ground at
 * the point (where it burnt, and on the paths and the glade), `near` how near those it is (1 to
 * 0), `bump` its lump(), `jit` its jitter (-0.5 to 0.5), `fire` burn(x, z, 1.3).
 */
export const mass = (
  x: number,
  z: number,
  d: number,
  k: number,
  g: number,
  gp: number,
  low: number,
  near: number,
  bump: number,
  jit: number,
  fire: number,
) =>
  g +
  (gp - g) * low -
  0.4 +
  k *
    (1 - low) *
    // Lower near the forest's paths and glade: undergrowth the palms stand over.
    (rise(d) * (1 - 0.55 * near) +
      // Hills inland, over the trees' line from the sand.
      40 * sm((d - 25) / 95) * (0.4 + 0.6 * noise(x / 70, z / 70, 5)) * (1 - 0.85 * near) +
      // Lumps the size of a crown and a jitter a point, both fading on the far hills, whose points are far apart.
      (bump * Math.min(0.5 + 0.13 * d, 4) +
        jit * (1.4 + 0.05 * d) * sm((d - 40) / 20) * (1 - near) * (1 - sm(4 * fire))) *
        sm(d / 1.5) *
        (1 - 0.8 * sm((d - 50) / 50)));

/** How far the sheet lies down on the ground at (x, z), o metres from the forest's paths and glade (off()): 0 to 1. */
export const lying = (x: number, z: number, o: number) =>
  Math.max(sm(2.5 * burn(x, z)), 1 - sm((o - 1) / 4));

/** How near (x, z) is to the forest's paths and glade, o metres from them: 1 to 0. */
export const nearness = (o: number) => 1 - sm((o - 4) / 16);
