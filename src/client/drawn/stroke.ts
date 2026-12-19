// Drawn strokes for the procedural textures (the user, 2026-12-19, data.ts): a weight mask of a
// square tile, 0 to 1 a texel, that a surface's generator mixes toward the ink's colour. Everything
// is in texels and wraps round the tile, so a seam drawn along an edge tiles with its neighbour.
// Made once at load, before the layer's own loop; nothing here runs in a frame.
import { clamp } from '../../shared/maths/clamp';
import { hash } from '../../shared/maths/hash';
import { CRACK_KINK, CRACK_TURN, RIVET_JITTER, RIVET_SHIFT } from './data';

/** A tile's ink, `n` texels a side, rows bottom up as the surfaces' layers. */
export type Ink = { n: number; w: Float32Array };

/**
 * A pen: its width in texels, how much its weight drops along a stroke (0: none), how far it
 * sways off the straight line (texels) over a wave of how many texels, and below which value of
 * the wave's noise it lifts off (0: never).
 */
export type Pen = { width: number; weight: number; wobble: number; wave: number; gap: number };

/**
 * Smooth value noise along a stroke at q (q >= 0), wrapping every p cells, on row `row` of seed s:
 * noise() of shared/maths at (q, row), without its two rows a line never reads.
 */
const along = (q: number, row: number, s: number, p: number) => {
  const i = Math.floor(q);
  const t = q - i;
  const u = t * t * (3 - 2 * t);
  return hash(i % p, row, s) * (1 - u) + hash((i + 1) % p, row, s) * u;
};

/** An empty ink of n x n texels. */
export const ink = (n: number): Ink => ({ n, w: new Float32Array(n * n) });

/**
 * A round dab of radius r texels at (x, y) (texel centres at half integers), soft over one texel
 * and of strength a: each texel keeps the most ink any dab gave it, so dabs along a line overlap
 * without darkening.
 */
export const dab = (k: Ink, x: number, y: number, r: number, a = 1) => {
  const { n, w } = k;
  const e = r + 1;
  for (let j = Math.floor(y - e); j <= Math.ceil(y + e); j++) {
    const dy = j + 0.5 - y;
    const row = (((j % n) + n) % n) * n;
    for (let i = Math.floor(x - e); i <= Math.ceil(x + e); i++) {
      const dx = i + 0.5 - x;
      const c = clamp(r + 0.5 - Math.sqrt(dx * dx + dy * dy)) * a;
      const at = row + (((i % n) + n) % n);
      if (c > w[at]) {
        w[at] = c;
      }
    }
  }
};

/**
 * A hand-drawn line from (x0, y0) to (x1, y1) with pen `p` and seed `s`: dabs half a texel apart,
 * swaying across the line by the pen's wobble, their weight and the pen's lifts from slow noise
 * along it. The noise's period is a whole number of waves along the line, so a line the tile's
 * length meets its own start where it wraps. `a` scales its strength, `wide` its width.
 */
export const line = (
  k: Ink,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  p: Pen,
  s: number,
  a = 1,
  wide = 1,
) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = Math.sqrt(dx * dx + dy * dy);
  if (l === 0) {
    return;
  }
  const waves = Math.max(1, Math.round(l / p.wave));
  const f = waves / l;
  const nx = -dy / l;
  const ny = dx / l;
  for (let t = 0; t <= l; t += 0.5) {
    const q = t * f;
    const off = p.wobble * (2 * along(q, 0, s, waves) - 1);
    const weight = 1 - p.weight * along(q * 2, 1, s + 1, waves * 2);
    const lift = p.gap > 0 ? clamp((along(q, 2, s + 2, waves) - p.gap) / 0.06) : 1;
    if (lift > 0) {
      dab(
        k,
        x0 + dx * (t / l) + nx * off,
        y0 + dy * (t / l) + ny * off,
        (p.width / 2) * wide * weight,
        a * lift,
      );
    }
  }
};

/**
 * A row of rivets from (x0, y0) to (x1, y1), one every `pitch` texels (as many as fit, evenly), each
 * a dot of radius about r, a little off its place and size as a hand sets them.
 */
export const rivets = (
  k: Ink,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  pitch: number,
  r: number,
  s: number,
  a = 1,
) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const m = Math.max(1, Math.round(Math.sqrt(dx * dx + dy * dy) / pitch));
  for (let i = 0; i < m; i++) {
    const t = (i + 0.5) / m;
    dab(
      k,
      x0 + dx * t + RIVET_SHIFT * (2 * hash(i, 0, s) - 1),
      y0 + dy * t + RIVET_SHIFT * (2 * hash(i, 1, s) - 1),
      r * (1 + RIVET_JITTER * (2 * hash(i, 2, s) - 1)),
      a,
    );
  }
};

/**
 * A hairline crack from (x, y), heading `heading` (radians), `length` texels long: straight runs
 * of about CRACK_KINK texels turning at each kink, tapering to nothing at its tip, with one branch
 * from about its middle when `branch`.
 */
export const crack = (
  k: Ink,
  x: number,
  y: number,
  heading: number,
  length: number,
  p: Pen,
  s: number,
  branch = true,
  a = 1,
) => {
  let px = x;
  let py = y;
  let h = heading;
  let t = 0;
  for (let i = 0; t < length; i++) {
    const run = CRACK_KINK * (0.6 + 0.8 * hash(i, 0, s));
    // Each kink turns either way, pulled back toward the crack's heading so it never curls.
    h += CRACK_TURN * (2 * hash(i, 1, s) - 1) + 0.4 * (heading - h);
    const ex = px + Math.cos(h) * run;
    const ey = py + Math.sin(h) * run;
    const taper = Math.sqrt(1 - t / length);
    line(k, px, py, ex, ey, p, s + 7 * i, a * (0.55 + 0.45 * taper), taper);
    if (branch && i === Math.floor(length / CRACK_KINK / 2)) {
      const side = hash(i, 2, s) < 0.5 ? -1 : 1;
      crack(
        k,
        ex,
        ey,
        h + side * (0.6 + 0.5 * hash(i, 3, s)),
        length * 0.4,
        p,
        s + 101,
        false,
        a * 0.8,
      );
    }
    px = ex;
    py = ey;
    t += run;
  }
};

/** A chip knocked out of an edge or a corner: a ragged spot of radius about r, a few dabs about (x, y). */
export const chip = (k: Ink, x: number, y: number, r: number, s: number, a = 1) => {
  for (let i = 0; i < 5; i++) {
    const ang = 2 * Math.PI * hash(i, 0, s);
    const d = r * 0.6 * hash(i, 1, s);
    dab(k, x + Math.cos(ang) * d, y + Math.sin(ang) * d, r * (0.35 + 0.35 * hash(i, 2, s)), a);
  }
};

/**
 * A dent's rim (2026-12-19, Tranquility's panels): an arc of radius r texels about (x, y), from
 * angle a0 to a1 (radians), in short straight runs of the pen, thinning toward both ends.
 */
export const arc = (
  k: Ink,
  x: number,
  y: number,
  r: number,
  a0: number,
  a1: number,
  p: Pen,
  s: number,
  a = 1,
) => {
  const m = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / 3));
  for (let i = 0; i < m; i++) {
    const t0 = a0 + ((a1 - a0) * i) / m;
    const t1 = a0 + ((a1 - a0) * (i + 1)) / m;
    const mid = Math.sin((Math.PI * (i + 0.5)) / m);
    line(
      k,
      x + r * Math.cos(t0),
      y + r * Math.sin(t0),
      x + r * Math.cos(t1),
      y + r * Math.sin(t1),
      p,
      s + 13 * i,
      a * (0.5 + 0.5 * mid),
      0.6 + 0.4 * mid,
    );
  }
};

/** Channel c (0-255) of a texel mixed toward the ink's channel `to` by weight w (0 to 1). */
export const inked = (c: number, w: number, to: number) => c + (to - c) * w;

/**
 * A run-off stain (2026-12-19, Landfall's rust): from (x, y), heading `heading` (radians), a few
 * drips side by side across `width` texels, each of its own length up to `length`, swaying by the
 * pen's wobble and narrowing and fading toward its end, as rust runs down from a seam or a rivet.
 */
export const streak = (
  k: Ink,
  x: number,
  y: number,
  heading: number,
  length: number,
  width: number,
  p: Pen,
  s: number,
  a = 1,
) => {
  const drips = Math.max(1, Math.round(width / p.width));
  const cx = Math.cos(heading);
  const cy = Math.sin(heading);
  for (let d = 0; d < drips; d++) {
    const o = drips == 1 ? 0 : (d / (drips - 1) - 0.5) * (width - p.width);
    const l = length * (0.45 + 0.55 * hash(d, 0, s));
    const waves = Math.max(1, Math.round(l / p.wave));
    for (let t = 0; t <= l; t += 0.5) {
      const f = t / l;
      const off = o + p.wobble * (2 * along((t * waves) / l, 0, s + d, waves) - 1);
      dab(
        k,
        x + cx * t - cy * off,
        y + cy * t + cx * off,
        (p.width / 2) * (1 - 0.5 * f),
        a * (1 - f) ** 0.7,
      );
    }
  }
};

/**
 * Mixes layer `l` of `px` (RGBA layers of n x n texels, as render/textures.ts makes them) toward
 * the colour `rgb` (0-255) by the ink's weight times `a`; the colour takes `tint` of the texel's
 * own times `shade`, so a stroke reads as drawn on what it lies on. Colour only: alpha (the height)
 * stays.
 */
export const stain = (
  px: Uint8ClampedArray,
  l: number,
  k: Ink,
  a: number,
  rgb: number[],
  tint: number,
  shade: number,
) => {
  const { n, w } = k;
  for (let t = 0; t < n * n; t++) {
    const m = w[t] * a;
    if (m > 0) {
      const o = (l * n * n + t) * 4;
      for (let c = 0; c < 3; c++) {
        px[o + c] = inked(px[o + c], m, rgb[c] + (shade * px[o + c] - rgb[c]) * tint);
      }
    }
  }
};

/**
 * Up to four inks of one size packed into the channels of an RGBA tile of bytes (2026-12-19,
 * Seraphfall's: its materials are drawn by the shader, which reads its strokes from such a tile):
 * ink i's weight, 0 to 255, in channel i; a channel with no ink stays 0.
 */
export const pack = (inks: Ink[]): Uint8ClampedArray => {
  const n = inks[0].n;
  // Clamped: a weight's byte is rounded and held within 0 to 255 as it is stored.
  const px = new Uint8ClampedArray(n * n * 4);
  for (let c = 0; c < inks.length; c++) {
    const { w } = inks[c];
    for (let t = 0; t < n * n; t++) {
      px[t * 4 + c] = 255 * w[t];
    }
  }
  return px;
};
