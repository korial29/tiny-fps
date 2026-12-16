// The map's build buffer: each pixel holds a material and a shade on that material's ramp, so a
// shadow is a step down the ramp and the picture keeps a small palette. Noise and dithering for
// the ground live here too. It becomes an ImageData once built.
import { RAMPS } from './data';
import type { Material } from './data';

export interface Pixels {
  w: number;
  h: number;
  /** The material of each pixel, its index in MATERIALS. */
  mat: Uint8Array;
  /** The shade of each pixel on its material's ramp, 0 the darkest; clamped when coloured. */
  lvl: Int8Array;
  /** How tall the thing standing on each pixel is, in pixels of shadow; 0 for the ground. */
  tall: Uint8Array;
}

export const MATERIALS = Object.keys(RAMPS) as Material[];
const INDEX = new Map(MATERIALS.map((m, i) => [m, i]));

export const pixels = (w: number, h: number): Pixels => ({
  w,
  h,
  mat: new Uint8Array(w * h),
  lvl: new Int8Array(w * h),
  tall: new Uint8Array(w * h),
});

const inside = (p: Pixels, x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h;

/** Sets a pixel to a material at a shade; one off the buffer is dropped. */
export const set = (p: Pixels, x: number, y: number, m: Material, lvl: number) => {
  x = Math.round(x);
  y = Math.round(y);
  if (inside(p, x, y)) {
    p.mat[y * p.w + x] = INDEX.get(m)!;
    p.lvl[y * p.w + x] = Math.round(lvl);
  }
};

/** Fills a rectangle with one material and shade. */
export const rect = (
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  m: Material,
  lvl: number,
) => {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      set(p, x + i, y + j, m, lvl);
    }
  }
};

/** Moves a pixel `d` steps along its ramp: negative darkens, as a shadow does. */
export const shade = (p: Pixels, x: number, y: number, d: number) => {
  x = Math.round(x);
  y = Math.round(y);
  if (inside(p, x, y)) {
    p.lvl[y * p.w + x] += d;
  }
};

/** Marks a pixel as standing `h` pixels tall: it casts a shadow that long (shadows()). */
export const raise = (p: Pixels, x: number, y: number, h: number) => {
  x = Math.round(x);
  y = Math.round(y);
  if (inside(p, x, y)) {
    p.tall[y * p.w + x] = Math.max(p.tall[y * p.w + x], h);
  }
};

/**
 * Darkens the ground behind everything standing, towards the bottom right: a pixel is in shadow
 * when something k pixels up and left of it stands at least k tall.
 */
export const shadows = (p: Pixels, depth = 2) => {
  const shaded = new Uint8Array(p.w * p.h);
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      const i = y * p.w + x;
      const t = p.tall[i];
      for (let k = 1; k <= t; k++) {
        const j = (y + k) * p.w + x + k;
        if (y + k < p.h && x + k < p.w && p.tall[j] < t - k + 1) {
          shaded[j] = 1;
        }
      }
    }
  }
  for (let i = 0; i < shaded.length; i++) {
    if (shaded[i]) {
      p.lvl[i] -= depth;
    }
  }
};

/** The material at a pixel. */
export const matAt = (p: Pixels, x: number, y: number): Material | undefined =>
  inside(p, x, y) ? MATERIALS[p.mat[y * p.w + x]] : undefined;

/** A fixed pseudo-random number in [0, 1) for a pixel and a seed: the map is the same each time. */
export const hash = (x: number, y: number, seed = 0): number => {
  let h =
    (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2246822519)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1) at a scale of `size` pixels. */
export const noise = (x: number, y: number, size: number, seed = 0): number => {
  const fx = x / size;
  const fy = y / size;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = smooth(fx - ix);
  const ty = smooth(fy - iy);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
};

/** Noise summed over octaves, from `size` down: broad shapes with fine grain on them. */
export const fbm = (x: number, y: number, size: number, seed = 0, octaves = 4): number => {
  let sum = 0;
  let amp = 0.5;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    sum += noise(x, y, size, seed + o * 17) * amp;
    total += amp;
    amp *= 0.5;
    size /= 2;
  }
  return sum / total;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A shade in [0, 1] as a step of an n-step ramp, ordered-dithered between steps. */
export const dither = (v: number, n: number, x: number, y: number): number => {
  const t = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  return Math.max(0, Math.min(n - 1, Math.floor(v * (n - 1) + t)));
};

/** Sets a pixel to a material at a shade in [0, 1], dithered between its ramp's steps. */
export const tone = (p: Pixels, x: number, y: number, m: Material, v: number) =>
  set(p, x, y, m, dither(v, RAMPS[m].length, Math.round(x), Math.round(y)));

const packed = (hex: string): number => {
  const v = parseInt(hex.slice(1), 16);
  return (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
};

/** The buffer's colours as an ImageData. */
export const imageOf = (p: Pixels): ImageData => {
  const words = MATERIALS.map(m => RAMPS[m].map(packed));
  const out = new Uint32Array(p.w * p.h);
  for (let i = 0; i < out.length; i++) {
    const ramp = words[p.mat[i]];
    out[i] = ramp[Math.max(0, Math.min(ramp.length - 1, p.lvl[i]))];
  }
  return new ImageData(new Uint8ClampedArray(out.buffer), p.w, p.h);
};
