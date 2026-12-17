// Landfall's islets, columns and spires (docs/BEACH.md): granite drawn as a stack of rings round
// isletOf()'s outline, so a tall column keeps its walls straight down to a wide, rough foot.
import { FRAME, ISLETS, SPIRES, STEPS, isletOf } from '../../shared/beach';
import { hash } from '../../shared/maths/hash';
import { noise } from '../../shared/maths/noise';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { stone } from '../shape/stone';
import { ease } from '../shape/ease';
import type { Ground } from './constants';
import { facet, rock } from './rocks';
import { SWIM_DEPTH } from '../../shared/constants/core';
import { FALL, FOOT, LUMP, SCREE, SPREAD, SWELL, SWELL_OVER, SWELL_TOP } from './data';

/**
 * An islet as rings round its outline, from the middle of its top down to under the bed: the top's
 * rounded edge where isletOf() puts it (the walls the map's boxes follow), straight walls a ring a
 * metre, roughened inward only, down under a swimmer's feet (FOOT), then a foot that swells out,
 * lumpy, to about a third wider at the bed (SPREAD), into the bed `gy` all round. `n` is how many points round.
 */
export const rings = (l: number[], n: number, gy: Ground): Vec3[][] => {
  const [x, z, R, , s] = l;
  const { g, mid, top, reach, outline } = isletOf(l);
  const sym = !!l[5];
  const water = FRAME.water;
  const w0 = water + FOOT;
  // At first a column's foot swells more than a wide islet's; then a column ends about a third
  // wider at the bed than where it starts, a wide islet a little less.
  const wide = SWELL_OVER[0] + SWELL_OVER[1] / R;
  const spread = SPREAD[0] + SPREAD[1] / R;
  /** A lump of granite, 0 to 1, about a metre across, read the same either side of the centre line. */
  const lump = (a: number, b: number, y: number) =>
    noise(1.1 * a + 0.45 * y + s, 1.1 * (sym ? Math.abs(b) : b) - 0.35 * y, s + 9);
  const out: Vec3[][] = [];
  const dirs = Array.from({ length: n }, (_, j) => {
    const t = (2 * Math.PI * j) / n;
    return [Math.cos(t), Math.sin(t)];
  });
  // The middle of the top, then the rounded edge exactly as isletOf() reaches it.
  out.push(dirs.map(() => [x, top, z]));
  for (const k of [1, 2, 3]) {
    const a = (Math.PI / 2) * (1 - k / 3);
    out.push(
      dirs.map(([ux, uz]) => {
        const u: Vec3 = [Math.cos(a) * ux, Math.sin(a), Math.cos(a) * uz];
        const d = reach(u);
        return [x + u[0] * d, mid + u[1] * d, z + u[2] * d];
      }),
    );
  }
  // The walls, a ring every 0.9 m or so down to the foot, pitted and banded a little, never out
  // past the boxes; then the foot down to under the bed, swelling and lumpy, its rings not level.
  // A low islet's rounded edge already ends under the water: its foot starts below it.
  const bed = g - 0.5;
  const walls = Math.max(0, Math.round((mid - w0) / 0.9));
  const ys = [
    ...Array.from({ length: walls }, (_, k) => mid + ((w0 - mid) * (k + 1)) / walls),
    ...FALL.map(d => w0 - d),
  ].filter((y, k, a) => y > bed + 0.3 && y < Math.min(mid, ...a.slice(0, k)) - 0.15);
  for (const y0 of [...ys, bed]) {
    out.push(
      dirs.map(([ux, uz]) => {
        const r = outline(ux, uz);
        const k = lump(ux * r, uz * r, 1.6 * y0);
        if (y0 >= w0) {
          // A band of softer stone every metre and a half, weathered in.
          const band = ease(1 - Math.abs(((y0 - mid) / 1.5) % 1) * 4);
          // The walls lean out a little toward the water, a hand at most over the boxes.
          const lean = (0.12 / R) * ease((mid - y0) / (mid - water));
          const d = r * (1 + lean - (0.09 * k + 0.05 * band) * ease((mid - y0) / 0.6));
          return [x + ux * d, y0, z + uz * d];
        }
        // The rings are not level, but none rises past FOOT, where a swimmer's feet are.
        const y = y0 == bed ? bed : Math.min(y0 + 0.35 * (lump(ux * r + 3, uz * r, 0) - 0.5), w0);
        // First by a hand at most within SWELL_TOP, then by SPREAD more within SWELL.
        const swell = (f: number) =>
          r * (1 + f * (wide * (0.6 + 0.8 * k) + SWELL_OVER[2])) + 0.3 * f * (k - 0.5);
        const d =
          swell(0.1 * ease((w0 - y) / SWELL_TOP)) +
          ease((w0 - y) / SWELL) * (r * spread * (0.7 + 0.6 * k) + LUMP * (k - 0.5));
        const [px, pz] = [x + ux * d, z + uz * d];
        // The bed ring goes half a metre into the bed where it ends, the bed falling or not.
        return [px, y0 == bed ? Math.min(bed, gy(px, pz) - 0.5) : y, pz];
      }),
    );
  }
  return out;
};

/** An islet of ISLETS, STEPS or SPIRES: granite from the bed up out of the water, wet up its walls. */
const islet = (o: number[], gy: Ground, l: number[], n: number, fallen = false) => {
  const s = l[4];
  const { g, top } = isletOf(l);
  const rs = rings(l, n, gy);
  // stone() takes its triangles as keys, each mapped to a point: ring k, point j round it.
  const tris: Vec3[][] = [];
  for (let k = 0; k + 1 < rs.length; k++) {
    for (let j = 0; j < n; j++) {
      const [a, b, c, d]: Vec3[] = [
        [k, j, 0],
        [k, (j + 1) % n, 0],
        [k + 1, j, 0],
        [k + 1, (j + 1) % n, 0],
      ];
      if (k > 0) {
        tris.push([a, b, c]);
      }
      tris.push([b, d, c]);
    }
  }
  const from = o.length;
  stone(o, tris, ([k, j]) => rs[k][j], g, top, s, 0.72 + 0.14 * hash(s, 5, 41), gy);
  for (let i = from; i < o.length; i += STRIDE) {
    const wet = FRAME.water + 0.15 + 0.3 * noise(0.6 * o[i], 0.6 * o[i + 2], 9);
    o[i + 9] *= 0.45 + 0.55 * ease((o[i + 1] - wet) / 0.4);
  }
  facet(o, from);
  if (fallen) {
    scree(o, gy, l);
  }
};

/**
 * Blocks fallen round the foot of a column or a spire, their tops SCREE under a swimmer's feet:
 * drawn only, as the foot. Their tops were up to a hand over the water and a swimmer went through
 * them (the user, 2026-12-11).
 */
const scree = (o: number[], gy: Ground, l: number[]) => {
  const [x, z, , , s] = l;
  const { outline } = isletOf(l);
  const n = 3 + Math.floor(2 * hash(s, 1, 77));
  for (let i = 0; i < n; i++) {
    const h = (k: number) => hash(s, i * 7 + k, 78);
    const t = (2 * Math.PI * (i + 0.6 * h(1))) / n;
    const [ux, uz] = [Math.cos(t), Math.sin(t)];
    const d = outline(ux, uz) * (1.1 + 0.3 * h(2)) + 0.3;
    const [bx, bz] = [x + ux * d, z + uz * d];
    const [R, H] = [0.7 + 0.6 * h(3), 1.4 + 0.8 * h(4)];
    const tip = FRAME.water - SWIM_DEPTH - SCREE[0] - SCREE[1] * h(5);
    rock(o, gy, [bx, bz, R, H, s * 13 + i, tip - H - gy(bx, bz)], 2);
  }
};

/**
 * Red's islets behind the tail (ISLETS, or a generated beach's `drawn`) and its columns up to the
 * spires (STEPS), from the bed up out of the water, on red's ground. A column is a metre across:
 * fewer points round it.
 */
export const islets = (gy: Ground, drawn: number[][] = ISLETS): number[] => {
  const o: number[] = [];
  drawn.forEach(l => islet(o, gy, l, 12));
  STEPS.forEach(l => islet(o, gy, l, 10, true));
  return o;
};

/** The two tall islets on the centre line (SPIRES), drawn once. */
export const spires = (gy: Ground): number[] => {
  const o: number[] = [];
  SPIRES.forEach(l => islet(o, gy, l, 16, true));
  return o;
};
