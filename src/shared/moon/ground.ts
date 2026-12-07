// The moon's ground height at a point: craters, ramps, hills and the flats.

import { noise } from '../maths/noise';
import { clamp } from '../maths/clamp';
import { HOLLOW } from './cracks';
import { KICKER_RECTS, LIP, ramped } from './rift';
import { ZED } from './constants';
import { BOWLS, RAMPS, RIDGE, HILL, MOUNDS, MOUND, RISE, FLATS } from './sites';

/** The smoothstep of t clamped to [0, 1]. */
export const sm = (t: number) => clamp(t) * clamp(t) * (3 - 2 * clamp(t));

/** The length of (a, b). */
export const far = (a: number, b: number) => Math.sqrt(a * a + b * b);

/** What the craters dig and raise at (x, z from the centre line). */
export const bowls = (x: number, z: number) => {
  let h = 0;
  for (const [cx, cz, r, k = 0.17] of BOWLS) {
    const d = far(x - cx, z - cz);
    // The bearing, as a point on a circle: the noises of the rim's radius and height turn with it.
    const [ux, uz] = d ? [(x - cx) / d, (z - cz) / d] : [1, 0];
    const q = (d / r) * (0.9 + 0.2 * noise(2.5 * ux + 0.37 * cx, 2.5 * uz + 0.21 * cz, 9));
    const rim = 0.03 + 0.045 * noise(4 * ux - 0.1 * cz, 4 * uz + 0.1 * cx, 10);
    // The rim is flat for 4 m: a rover's belly clears it.
    const s = 1 - clamp((q - 1 - 4 / r) / 0.6);
    h += r * (q < 1 ? (k + rim) * q * q - k : rim * s * s);
  }
  return h;
};

/**
 * How much of a mound's height there is at x, across it: all of it for 4 m each side of its
 * middle cx, none 8 m further, and none over the spurs that close the rille's east end. Straight
 * between the lattice's lines, so the ground between two nodes is what at() says.
 */
export const across = (cx: number, x: number) => {
  const f = (u: number) => clamp((12 - Math.abs(u - cx)) / 8) * clamp((152 - u) / 4);
  const x0 = 4 * Math.floor(x / 4);
  return f(x0) + ((f(x0 + 4) - f(x0)) * (x - x0)) / 4;
};

/**
 * Where the small relief stays out, besides FLATS: the strips whose jumps are measured, x0, z0, x1,
 * z1 with z from the centre line. The west long jump's take-off and landing, the bridge's ends,
 * the east stones' approaches, and the two mounds a rover flies the rille from with their flanks
 * (their run-ups are in FLATS). All to 16 m from the centre line, where the field's mounds begin
 * at the nearest: what was level there stays level.
 */
export const STRIPS = [
  [8, 0, 28, 16],
  [70, 0, 90, 16],
  [122, 0, 139, 16],
  [36, 0, 60, 16],
  [132, 0, 156, 16],
];

/**
 * The small relief, laid over everything: the moon is rugged, no ground is dead flat for long.
 * `out` is how far out of the arena (under 0: in it). The lattice is 4 m: it carries hummocks and
 * pans from 8 m across, no less (what is finer is drawn only), and a patch is exactly level only
 * if every node within 5.7 m of it is, so a level patch costs 6 m of margin whatever its size. In
 * the arena, over the slabs, only hummocks (up to 0.45 m, nothing under the floor), gentle;
 * outside, hummocks, shallow pans and a slow swell, -0.45 to 0.55 m, on every 10 m or so. It is
 * exactly 0 on the arena's edge (the slabs end there), on the lips, on
 * STRIPS, on FLATS (a base, a rover's place; 1.8 m round a pack or a spawn), and stays off
 * the jump ramps outside with their run-ups and landings, the craters and the dishes' hill.
 */
const rough = (x: number, z: number, out: number) => {
  const gap = (l: number[][], by: number, over: number) =>
    l.reduce(
      (m, [x0, z0, x1, z1]) =>
        m * sm((far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)) - by) / over),
      1,
    );
  if (out < 0) {
    // The lip here and 6 m each way, as deep as it gets.
    const i = Math.min(Math.max(Math.floor(x), 6), LIP.length - 7);
    const lip = Math.max(...LIP.slice(i - 6, i + 7), 0);
    return (
      (0.6 * Math.max(noise(x / 5, z / 5, 61) - 0.42, 0) +
        0.25 * Math.max(noise(x / 9, z / 9, 67) - 0.5, 0)) *
      sm(-out / 4) *
      sm((z - 14 - lip) / 3) *
      // A point (a pack, a spawn) is level for 1.8 m round it; a base's rectangle to its edge.
      gap(
        FLATS.filter(f => f[0] === f[2]),
        7.5,
        2,
      ) *
      gap(
        FLATS.filter(f => f[0] < f[2]),
        5.7,
        2,
      ) *
      gap(STRIPS, 5.7, 2)
    );
  }
  let m = sm(out / 4) * (Math.abs(x - 80) < 96 ? sm((z - 10) / 6) : 1);
  for (const [rx, rz, ax, az] of RAMPS) {
    const [p, q] = [x - rx, z - rz];
    const a = p * ax + q * az;
    m *= sm(
      (far(Math.max(-22 - a, a - 38, 0), Math.max(Math.abs(p * az - q * ax) - 10, 0)) - 2) / 4,
    );
  }
  // Nor on a crater and its rim (the rim of a small one is no higher than a hummock), nor on the dishes' hill, as steep as a body stands on.
  for (const [cx, cz, r] of BOWLS) {
    m *= sm((far(x - cx, z - cz) / r - 1.3) / 0.25);
  }
  m *= sm((far(x - HILL[0], z - HILL[1]) - 40) / 20);
  return (
    (0.75 * Math.max(noise(x / 5, z / 5, 61) - 0.42, 0) -
      0.8 * Math.max(noise(x / 7, z / 7, 63) - 0.6, 0) +
      0.25 * (noise(x / 11, z / 11, 65) - 0.5)) *
    m
  );
};

/**
 * The height of the crater floor round the arena. Only + - * /, Math.sqrt, Math.abs, min, max, floor
 * and the integer hash: every engine builds the same lattice. In the arena, the field (see FLATS)
 * and the mounds; exactly 0 for 12 m round it (a rectangle on lattice lines, so between the nodes
 * too); then rolling hills, the pieces above, then the crater wall: it starts 0.78 of the way to the bound,
 * is 20 m high on it and, past it where nobody goes, rounds off under a crest of 28 to 48 m that
 * rolls slowly and falls to the plain at 1.65 of the bound. Lower than the ranges drawn far behind it.
 */
export const at = (x: number, z: number): number => {
  z = Math.abs(z - ZED / 2);
  const k = far((x - 80) / 300, z / 360);
  const t = Math.max((k - 0.78) / 0.22, 0);
  const dug = bowls(x, z);
  // How far out of the arena (under 0: in it).
  const out = Math.max(Math.abs(x - 80) - 80, z - 140);
  let h =
    sm((out - 12) / 48) *
    (1 - 0.7 * sm(t)) *
    (16 * noise(x / 96, z / 96, 1) +
      6 * noise(x / 52, z / 52, 4) +
      5 * noise(x / 36, z / 36, 2) +
      1.4 * noise(x / 22, z / 22, 3) -
      14.2);
  if (out < 0) {
    // The field: swells and mounds over the slabs, never under them, flat by the lips, the edge and the FLATS.
    // It starts 16 to 26 m from the centre line, not along a ruled line.
    let m = sm((z - 16 - 10 * noise(x / 19, 0.5, 37)) / 8) * sm(-out / 10);
    for (const [x0, z0, x1, z1] of FLATS) {
      // (A point is level for 1.8 m round it as it is walked on: every node within 7.5 m.)
      m *= sm(
        (far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)) - (x0 < x1 ? 6 : 7.5)) / 6,
      );
    }
    // Under the rovers' ramps: level, the field back 6 m past them.
    for (const [x0, z0, x1, z1] of KICKER_RECTS) {
      m *= sm(far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0)) / 6);
    }
    h =
      m *
      Math.min(
        Math.max(4.8 * noise(x / 15, z / 15, 21) - 0.9, 0) +
          Math.max(3 * noise(x / 31, z / 31, 23) - 0.6, 0),
        2.6,
      );
    // The hollow: the field gives way to a bowl, back to 0 by the edge of its square.
    const s = sm((10 - far(x - HOLLOW[0], z - (HOLLOW[1] - ZED / 2))) / 8);
    h = h * (1 - s) - HOLLOW[2] * s;
    for (const cx of MOUNDS) {
      h += MOUND * clamp((8 + RISE - z) / RISE) * across(cx, x);
    }
    // The rovers' ramps over the cracks (moon/rift.ts).
    h += ramped(x, z);
    // No relief in the rille: its nodes are the lips'.
    h = z < 8 ? 0 : h;
  }
  h += dug + rough(x, z, out) * (1 - sm(t));
  for (const [rx, rz, ax, az] of RAMPS) {
    const [p, q] = [x - rx, z - rz];
    const a = p * ax + q * az;
    h +=
      5.6 * clamp(Math.min(a / 16, (32 - a) / 12)) * clamp((18 - Math.abs(p * az - q * ax)) / 12);
  }
  const d = clamp(far(x - RIDGE[0], Math.max(z - RIDGE[1], 0)) / 36);
  h += 12 * (1 - d * d) * (1 - d * d) + 8 * sm((36 - far(x - HILL[0], z - HILL[1])) / 24);
  let w = 10 * t * (1 + t);
  if (k > 1) {
    // Past the bound the wall rounds off under a crest that rolls slowly (170 m and 70 m to a wave: no tooth on the skyline), then falls to the plain.
    const crest = 28 + 14 * noise(x / 170, z / 170, 5) + 6 * noise(x / 70, z / 70, 7);
    const soft = 10 * sm((k - 1) / 0.1);
    w =
      ((w + crest - Math.sqrt((w - crest) * (w - crest) + soft * soft)) / 2) *
      (1 - sm((k - 1.3) / 0.35));
  }
  // Soften the ridge where rovers can now cross behind the dome.
  h *= 1 - 0.55 * sm((16 - far(x - 44, z - 122)) / 10);
  // The Bowl's floor stays 5 m over the kill floor.
  return Math.max(h, -14.5) + w;
};
