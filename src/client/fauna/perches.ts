// Where the gulls may stand, found once at load: on what is drawn (the wreck's back is a curve over the boxes it
// collides with), level, under the open sky, clear of every solid.
import { hash } from '../../shared/maths/hash';
import type { World } from '../../shared/world';
import { STRIDE } from '../mesh';
import { CRAB } from './data';
import type { Habitat, Zone } from './data';
import { ahead, free } from './solid';

export interface Perch {
  x: number;
  y: number;
  z: number;
}

const SKY = 60;
/** Tries a place asked for. */
const TRIES = 14;
/** Metres between two gulls at least. */
const APART = 1.3;

const spot = ([x0, z0, x1, z1]: Zone, i: number, j: number): [number, number] => [
  x0 + (x1 - x0) * hash(i, j, 911),
  z0 + (z1 - z0) * hash(i, j, 912),
];

/** The top of the world's solids at (x, z). */
export const top = (w: World, x: number, z: number): number =>
  SKY - ahead(w, x, SKY, z, 0, -1, 0, SKY + 10, 0);

/** The highest drawn point over each of `at` within half a metre over or under its solid's top, from the first `n` vertices of `level`: one pass. */
const drawnTops = (at: Perch[], level: Float32Array, n: number) => {
  const over = at.map(p => p.y - 0.5);
  const S = STRIDE;
  for (let o = 0; o < n * S; o += 3 * S) {
    const [ax, az, bx, bz, cx, cz] = [
      level[o],
      level[o + 2],
      level[o + S],
      level[o + S + 2],
      level[o + 2 * S],
      level[o + 2 * S + 2],
    ];
    for (let i = 0; i < at.length; i++) {
      const { x, z, y } = at[i];
      if (
        (ax < x && bx < x && cx < x) ||
        (ax > x && bx > x && cx > x) ||
        (az < z && bz < z && cz < z) ||
        (az > z && bz > z && cz > z)
      ) {
        continue;
      }
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (!(u >= 0 && v >= 0 && u + v <= 1)) {
        continue;
      }
      const h = u * level[o + 1] + v * level[o + S + 1] + (1 - u - v) * level[o + 2 * S + 1];
      if (h > over[i] && h < y + 0.5) {
        over[i] = h;
      }
    }
  }
  at.forEach((p, i) => (p.y = over[i] > p.y - 0.5 ? over[i] : p.y));
};

/** The perches of `h` on the world `w`; laid on the first `n` vertices of `level`, where given, else on the solids. */
export const perchesOf = (w: World, h: Habitat, level?: Float32Array, n = 0): Perch[] => {
  const out: Perch[] = [];
  h.perches.forEach(({ zone, n: want }, i) => {
    let got = 0;
    for (let j = 0; j < TRIES * want && got < want; j++) {
      const [x, z] = spot(zone, i, j);
      const y = top(w, x, z);
      const level4 = [
        [0.3, 0],
        [-0.3, 0],
        [0, 0.3],
        [0, -0.3],
      ].every(([a, b]) => Math.abs(top(w, x + a, z + b) - y) < 0.12);
      if (
        y > 0.12 &&
        level4 &&
        free(w, x, y + 0.45, z, 0.35) &&
        out.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > APART ** 2)
      ) {
        out.push({ x, y, z });
        got++;
      }
    }
  });
  if (level) {
    drawnTops(out, level, n);
  }
  return out;
};

/** `n` homes in the zones by their shares, each where `ok` says so. */
export const homes = (
  zones: readonly { zone: Zone; share: number }[],
  n: number,
  seed: number,
  ok: (x: number, z: number) => boolean,
): [number, number][] => {
  const total = zones.reduce((s, z) => s + z.share, 0);
  const out: [number, number][] = [];
  // Taken in turn by their shares, so that fewer of them still live all over the map.
  const owed = zones.map(() => 0);
  for (let i = 0; i < n; i++) {
    zones.forEach((z, k) => (owed[k] += z.share / total));
    const k = owed.indexOf(Math.max(...owed));
    owed[k]--;
    for (let j = 0; j < 40; j++) {
      const [x, z] = spot(zones[k].zone, seed + i, j);
      if (ok(x, z) && out.every(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 > CRAB.room)) {
        out.push([x, z]);
        break;
      }
    }
  }
  return out;
};
