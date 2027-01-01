// The landing's cliff rock: where its beds and cracks run and how far they stand out, and its paint.
// The beds go through the walls (cliff.ts), the climbs' columns (column.ts) and the boulders alike.
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import { TEX } from '../../../shared/types';
import { facet } from '../../jungle/rocks';
import { STRIDE } from '../../mesh';
import { BEDS, CRACKS, LIGHT } from './data';

/** The height of each bed's foot where z is 0, before it wanders. */
const FEET = (() => {
  const out = [BEDS.from];
  for (let n = 0; out[n] < 60; n++) {
    out.push(out[n] + BEDS.least + BEDS.more * hash(n, 1, 231) ** 2);
  }
  return out;
})();

/** The height of bed `n`'s foot at `s`, metres along the rock. */
export const bedFoot = (n: number, s: number): number =>
  FEET[n] - BEDS.dip * s + BEDS.wave * (noise(s / BEDS.size, n * 0.37, 233) - 0.5);

/** The bed at height y, and how far up it y is, 0 to 1. */
const bedAt = (s: number, y: number): [number, number] => {
  // From the last foot that is under y however it wanders.
  let n = 0;
  let top = FEET.length - 1;
  const sure = y + BEDS.dip * s - BEDS.wave / 2;
  while (top - n > 1) {
    const mid = (n + top) >> 1;
    if (FEET[mid] <= sure) {
      n = mid;
    } else {
      top = mid;
    }
  }
  while (n < FEET.length - 2 && bedFoot(n + 1, s) <= y) {
    n++;
  }
  const [a, b] = [bedFoot(n, s), bedFoot(n + 1, s)];
  return [n, clamp((y - a) / (b - a))];
};

/** Whether the seam at bed `n`'s foot hardly opens. */
const tight = (n: number) => hash(n, 4, 251) < BEDS.tight;

/** The heights where the beds between y0 and y1 turn at `s`: each one's foot, and its face's lower and upper edge; its middle alone over a tight seam. The same number all along s0 to s1. */
export const bedRows = (y0: number, y1: number, s0: number, s1: number) => {
  const all = FEET.map((_, n) => n).filter(n => {
    const span = [s0, (s0 + s1) / 2, s1].map(s => bedFoot(n, s));
    return n && Math.max(...span) > y0 - 2.5 && Math.min(...span) < y1 + 0.6;
  });
  return (s: number): number[] =>
    all.flatMap(n => {
      const [a, b] = [bedFoot(n, s), bedFoot(n + 1, s)];
      const [low, high] = [a + BEDS.seam * (b - a), b - BEDS.seam * (b - a)];
      return tight(n) ? [(low + high) / 2] : [a, low, high];
    });
};

/** How far back bed `n`'s face is at `s`, 0 (proud) to 1: block by block. */
const blockAt = (n: number, s: number): number => {
  const w = BEDS.block[0] + (BEDS.block[1] - BEDS.block[0]) * hash(n, 2, 235);
  const u = s / w + hash(n, 3, 235);
  const i = Math.floor(u);
  const t = clamp(((u - i) * w) / BEDS.soft);
  const at = (k: number) => hash(k, n, 237);
  return at(i - 1) + (at(i) - at(i - 1)) * t * t * (3 - 2 * t);
};

/** How open the seam at bed `n`'s foot is at `s`, 0 to 1. */
const seamAt = (n: number, s: number): number =>
  (tight(n) ? 0.2 : 1) * clamp(2.6 * noise(s / 1.7, n * 1.7, 253) - 0.65);

/** How far back the rock stands at `s` and height y, 0 (proud) to 1: its beds, worn in at their seams. */
export const relief = (s: number, y: number): number => {
  const [n, t] = bedAt(s, y);
  const own = 0.55 * blockAt(n, s) + 0.34 * noise(s / 0.9, y / 0.8, 239);
  const edge = clamp(1 - Math.min(t, 1 - t) / BEDS.seam);
  // At a seam the two beds meet.
  const other = 0.55 * blockAt(Math.max(t < 0.5 ? n - 1 : n + 1, 0), s);
  const open = BEDS.worn * seamAt(t < 0.5 ? n : n + 1, s);
  return clamp(own + edge * (Math.max(0, 0.55 * (other - own)) + open));
};

/** The cracks down a wall, between s0 and s1 along it. */
export const cracksIn = (s0: number, s1: number, seed: number): number[] => {
  const out: number[] = [];
  for (let i = Math.floor(s0 / CRACKS.each); i * CRACKS.each < s1; i++) {
    const s = (i + 0.2 + 0.6 * hash(i, seed, 241)) * CRACKS.each;
    if (hash(i, seed, 243) > CRACKS.empty && s > s0 + 0.5 && s < s1 - 0.5) {
      out.push(s);
    }
  }
  return out;
};

/** The rock's light at a point whose normal looks up by `up`: a tone a bed, its seams dark, rain's streaks down what is steep, damp at the cliffs' foot. */
const lightAt = (x: number, y: number, z: number, up: number, light: number): number => {
  const s = z + 0.35 * x - 32;
  const [n, t] = bedAt(s, y);
  const steep = 1 - clamp((up - 0.3) / 0.45);
  const edge = clamp(1 - Math.min(t, 1 - t) / (0.8 * BEDS.seam));
  const tone = 1 + LIGHT.tones * (hash(n, 5, 245) - 0.5);
  const streak = 1 - 0.34 * clamp(3 * noise((x + z) / 0.55, y / 7, 247) - 1.4);
  const side =
    LIGHT.face * tone * (1 - (1 - LIGHT.seam) * edge * seamAt(t < 0.5 ? n : n + 1, s)) * streak;
  const mottle = 0.8 + 0.4 * noise(z / 1.3 + x, y / 1.1 + x / 2, 249);
  const deep = 0.72 + 0.28 * clamp((y - 4) / 8);
  return light * mottle * deep * (side * steep + LIGHT.top * (1 - steep));
};

/**
 * Paints the rock of `o` from the float `from` on, its faces near flat (`flat` turns of their normals,
 * jungle/rocks.ts facet()): TEX.STONE, the landing's own (texture.ts), laid along each triangle's plane.
 */
export const stony = (o: number[], from: number, light = 1, flat = 3) => {
  for (let i = 0; i < flat; i++) {
    facet(o, from);
  }
  for (let t = from; t < o.length; t += 3 * STRIDE) {
    const [a, b, c] = [t, t + STRIDE, t + 2 * STRIDE];
    const [ux, uy, uz] = [o[b] - o[a], o[b + 1] - o[a + 1], o[b + 2] - o[a + 2]];
    const [vx, vy, vz] = [o[c] - o[a], o[c + 1] - o[a + 1], o[c + 2] - o[a + 2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx].map(Math.abs);
    const flatly = n[1] > Math.max(n[0], n[2]);
    for (const i of [a, b, c]) {
      const [x, y, z] = [o[i], o[i + 1], o[i + 2]];
      const [u, v] = flatly ? [x + 7.3, z] : n[0] > n[2] ? [z, y] : [x + 3.1, y];
      o[i + 6] = (u * 2) / LIGHT.tile;
      o[i + 7] = (v * 2) / LIGHT.tile;
      o[i + 8] = TEX.STONE;
      o[i + 9] = Math.min(lightAt(x, y, z, o[i + 4], light), 1.9);
    }
  }
};

/** `o` without its triangles of no area, from the float `from` on. */
export const trim = (o: number[], from: number) => {
  let w = from;
  for (let t = from; t < o.length; t += 3 * STRIDE) {
    const [a, b, c] = [t, t + STRIDE, t + 2 * STRIDE];
    const [ux, uy, uz] = [o[b] - o[a], o[b + 1] - o[a + 1], o[b + 2] - o[a + 2]];
    const [vx, vy, vz] = [o[c] - o[a], o[c + 1] - o[a + 1], o[c + 2] - o[a + 2]];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-5) {
      o.copyWithin(w, t, t + 3 * STRIDE);
      w += 3 * STRIDE;
    }
  }
  o.length = w;
};
