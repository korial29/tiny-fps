// Highline's steel and paint: x and y metres from a 4 m tile's corner, y up (concrete.ts).
import { hash } from '../../../shared/maths/hash';
import { put, type Layer } from './concrete';
import { HS } from './ids';
import { clamp } from '../../../shared/maths/clamp';
import { ease } from '../../shape/ease';
import { fbm, grain, lattice } from './noise';
import { DRAWN_INK, PLATE_RIVETS, TILE as M } from '../data';
import { INK_RGB, SEAM } from '../../drawn/data';
import { ink, inked, line, rivets } from '../../drawn/stroke';

/** Texels a metre of a surface. */
const T = HS / M;

/**
 * Scratches: `n` short straight strokes drawn once into a tile's worth of weights (0 to 1), each
 * a texel or so wide, wrapping round the tile; mostly near level, as boots and crates leave them.
 */
const scratches = (n: number, seed: number) => {
  const w = new Float32Array(HS * HS);
  for (let s = 0; s < n; s++) {
    const x0 = hash(s, 0, seed) * HS;
    const y0 = hash(s, 1, seed) * HS;
    const a = (hash(s, 2, seed) - 0.5) * 1.2 + (hash(s, 5, seed) < 0.3 ? Math.PI / 2 : 0);
    const len = 8 + 40 * hash(s, 3, seed);
    const k = 0.4 + 0.6 * hash(s, 4, seed);
    for (let t = 0; t < len; t += 0.5) {
      const x = Math.floor(x0 + Math.cos(a) * t);
      const y = Math.floor(y0 + Math.sin(a) * t);
      const at = (((y % HS) + HS) % HS) * HS + (((x % HS) + HS) % HS);
      w[at] = Math.max(w[at], k * Math.sin((Math.PI * t) / len));
    }
  }
  return w;
};

/** Painted structural steel, a mid blue-grey: an orange peel, a slow mottle, a few scratches, rare rust blooms. */
export const steel: Layer = (px, o) => {
  const peel = lattice(256, 161);
  const cloud = fbm(4, 4, 163);
  const rust = fbm(6, 3, 165);
  const sc = scratches(60, 167);
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const p = peel(u * 256, v * 256);
      const m = cloud(u, v);
      const r = ease((rust(u, v) - 0.74) / (0.86 - 0.74)) * 0.5;
      const s = sc[j * HS + i];
      const k = (0.93 + 0.1 * m) * (0.97 + 0.05 * p) * (1 + 0.25 * s);
      put(
        px,
        o,
        j * HS + i,
        (148 * (1 - r) + 112 * r) * k,
        (154 * (1 - r) + 80 * r) * k,
        (164 * (1 - r) + 60 * r) * k,
        0.65 + 0.06 * p - 0.08 * s - 0.05 * r,
      );
    }
  }
};

/**
 * Diamond tread plates of 1 m by 2 m: raised lugs 4 cm apart, each leaning the other way from its
 * neighbours, worn bright on their tips; grime in the valleys, dark seams with a rust line, and a
 * countersunk bolt at each corner and halfway up each long side.
 */
export const tread: Layer = (px, o) => {
  const P = 0.04;
  const grime = fbm(8, 3, 171);
  const g = grain(HS, 173);
  /** How much of texel (i, j) a lug covers: soft over the texel or so its narrow side spans. */
  const lug = (i: number, j: number) => {
    const x = ((i + 0.5) / HS) * M;
    const y = ((j + 0.5) / HS) * M;
    const ca = Math.floor(x / P);
    const cb = Math.floor(y / P);
    const lx = x / P - ca - 0.5;
    const ly = y / P - cb - 0.5;
    const s = (ca + cb) & 1 ? 1 : -1;
    const qx = (lx + s * ly) * Math.SQRT1_2;
    const qy = (lx - s * ly) * Math.SQRT1_2;
    return ease((Math.sqrt((qx / 0.4) ** 2 + (qy / 0.13) ** 2) - 1.5) / (0.6 - 1.5));
  };
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const x = u * M;
      const y = v * M;
      const fx = x % 1;
      const fy = y % 2;
      const edge = Math.min(fx, 1 - fx, fy, 2 - fy);
      const bx = Math.min(Math.abs(fx - 0.04), Math.abs(fx - 0.96));
      const by = Math.min(Math.abs(fy - 0.04), Math.abs(fy - 1), Math.abs(fy - 1.96));
      const bolt = Math.sqrt(bx * bx + by * by);
      const l = lug(i, j);
      const gr = grime(u, v);
      const k = (0.9 + 0.14 * gr) * (0.96 + 0.08 * g[j * HS + i]);
      if (edge < 0.004) {
        put(px, o, j * HS + i, 60, 46, 36, 0.2);
      } else if (bolt < 0.016) {
        const t = bolt / 0.016;
        const kk = t > 0.8 ? 0.5 : 0.85 + 0.1 * (1 - t);
        put(px, o, j * HS + i, 128 * kk, 130 * kk, 132 * kk, t > 0.8 ? 0.4 : 0.6);
      } else {
        const valley = (1 - l) * (0.55 + 0.45 * gr);
        const rust = ease((edge - 0.02) / (0.005 - 0.02)) * 0.35;
        const c = 108 + 26 * l - 16 * valley;
        put(
          px,
          o,
          j * HS + i,
          (c * (1 - rust) + 110 * rust) * k,
          (c * 1.02 * (1 - rust) + 72 * rust) * k,
          (c * 1.05 * (1 - rust) + 52 * rust) * k,
          clamp(0.55 + 0.16 * l),
        );
      }
    }
  }
};

/**
 * Painted steel plates of 2 m, near white so the brush tint is their colour: a soft weld between
 * plates with a few chips of primer along it, an orange peel, a chalky mottle, and faint streaks
 * hanging from each plate's top edge. Drawn over it (the user, 2026-12-19): each seam in brown ink,
 * with a row of rivets either side.
 */
export const paint: Layer = (px, o) => {
  const ik = ink(HS);
  const [off, pitch, r] = PLATE_RIVETS;
  for (let a = 0; a < M; a += 2) {
    line(ik, a * T, 0, a * T, HS, SEAM, 401 + a);
    line(ik, 0, a * T, HS, a * T, SEAM, 405 + a);
    for (const side of [-1, 1]) {
      rivets(
        ik,
        (a + side * off) * T,
        0,
        (a + side * off) * T,
        HS,
        pitch * T,
        r * T,
        411 + a + side,
      );
      rivets(
        ik,
        0,
        (a + side * off) * T,
        HS,
        (a + side * off) * T,
        pitch * T,
        r * T,
        421 + a + side,
      );
    }
  }
  const drawn = ik.w;
  const [ir, ig, ib] = INK_RGB;
  const wk = DRAWN_INK.paint;
  const peel = lattice(256, 181);
  const cloud = fbm(3, 4, 183);
  const streak = lattice(80, 185);
  const chip = lattice(256, 187);
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const x = u * M;
      const y = v * M;
      const fx = x % 2;
      const fy = y % 2;
      const seam = Math.min(fx, 2 - fx, fy, 2 - fy);
      const p = peel(u * 256, v * 256);
      const m = cloud(u, v);
      // Rain off each plate's top edge (the tile's top, and its middle).
      const fall = Math.exp(-(2 - fy) / 0.9);
      const st = (0.6 * streak(x * 6, 0) + 0.4 * streak(x * 17 + 31, 0)) ** 3 * fall;
      const ch = seam < 0.03 && chip(u * 256, v * 256) > 0.93 - 0.04 * (1 - seam / 0.03) ? 1 : 0;
      // The butt weld between plates: a soft shadow line, a little proud.
      const weld = ease((seam - 0.009) / (0.002 - 0.009));
      const k = (0.95 + 0.06 * m) * (0.985 + 0.03 * p) * (1 - 0.18 * st) * (1 - 0.08 * weld);
      const w = drawn[j * HS + i] * wk;
      if (ch) {
        put(
          px,
          o,
          j * HS + i,
          inked(176 * k, w, ir),
          inked(174 * k, w, ig),
          inked(170 * k, w, ib),
          0.7,
        );
      } else {
        put(
          px,
          o,
          j * HS + i,
          inked(240 * k, w, ir),
          inked(240 * k, w, ig),
          inked(238 * k, w, ib),
          0.78 + 0.04 * p + 0.05 * weld,
        );
      }
    }
  }
};

/** A painted floor, near white so the tint is its colour: the sand of the concrete under the coat, worn through in patches. */
export const deck: Layer = (px, o) => {
  const wear = fbm(6, 5, 191);
  const sand = lattice(256, 193);
  const g = grain(HS, 195);
  const sc = scratches(90, 197);
  for (let j = 0; j < HS; j++) {
    for (let i = 0; i < HS; i++) {
      const u = (i + 0.5) / HS;
      const v = (j + 0.5) / HS;
      const w = ease((wear(u, v) - 0.6) / (0.72 - 0.6));
      const s = sand(u * 256, v * 256);
      const sk = sc[j * HS + i];
      const k = (0.96 + 0.05 * s + 0.02 * (g[j * HS + i] - 0.5)) * (1 - 0.15 * sk);
      const c = 236 * (1 - w) + 196 * w;
      put(px, o, j * HS + i, c * k, c * k, (c - 4 * w) * k, 0.75 + 0.04 * s - 0.08 * w - 0.06 * sk);
    }
  }
};
