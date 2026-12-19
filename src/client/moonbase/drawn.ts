// The moon base's drawn strokes (data.ts, the user, 2026-12-19): the moon's own copy of the shared
// layers (render/textures.ts), its panels inked with the stroke kit (drawn/), made once when its
// chunk loads (Decor.layers). Colour only: the height in alpha stays, so the pixel mode's creases
// do not ink the strokes a second time.
import { clamp } from '../../shared/maths/clamp';
import { hash } from '../../shared/maths/hash';
import { noise } from '../../shared/maths/noise';
import { TEX } from '../../shared/types';
import { INK_RGB } from '../drawn/data';
import { arc, chip, ink, inked, line, rivets } from '../drawn/stroke';
import type { Ink } from '../drawn/stroke';
import { TILE } from '../render/constants';
import { SIZE, textures } from '../render/textures';
import {
  CORNER_CHIPS,
  DENTS,
  HULL_RIVETS,
  INK_SHADE,
  INK_TINT,
  MOON_INK,
  MOON_SCRATCH,
  MOON_SEAM,
  PANEL_RIVETS,
  SCRATCHES,
  STRIPE,
  STRIPE_RGB,
  STRIPE_SWAY,
} from './data';

/** Texels a metre of the shared layers. */
const T = SIZE / TILE;

/**
 * A tile of panels: seams in ink down each x of `xs` and across each y of `ys` (texels), a row of
 * rivets either side of each (off, pitch, radius in metres), chips at a share of the crossings,
 * and the tile's scratches and dents. Returns the seams' ink and the light marks' apart.
 */
const panels = (xs: number[], ys: number[], [off, pitch, r]: number[], s: number) => {
  const seams = ink(SIZE);
  const marks = ink(SIZE);
  for (const x of xs) {
    line(seams, x, 0, x, SIZE, MOON_SEAM, s + x);
    for (const side of [-1, 1]) {
      rivets(
        seams,
        x + side * off * T,
        0,
        x + side * off * T,
        SIZE,
        pitch * T,
        r * T,
        s + 3 * x + side,
      );
    }
  }
  for (const y of ys) {
    line(seams, 0, y, SIZE, y, MOON_SEAM, s + 50 + y);
    for (const side of [-1, 1]) {
      rivets(
        seams,
        0,
        y + side * off * T,
        SIZE,
        y + side * off * T,
        pitch * T,
        r * T,
        s + 60 + 3 * y + side,
      );
    }
  }
  for (const x of xs) {
    for (const y of ys) {
      if (hash(x, y, s + 7) < CORNER_CHIPS) {
        const ang = 2 * Math.PI * hash(x, y, s + 8);
        const d = 2 + 2 * hash(x, y, s + 9);
        chip(
          marks,
          x + Math.cos(ang) * d,
          y + Math.sin(ang) * d,
          2 + 1.5 * hash(x, y, s + 10),
          s + x + 5 * y,
          MOON_INK.chip,
        );
      }
    }
  }
  for (let i = 0; i < SCRATCHES; i++) {
    // Mostly along the tile, within 0.4 rad of level, kept off the seams' rivets by where it starts.
    const x = SIZE * hash(i, 0, s + 20);
    const y = 12 + (SIZE - 24) * hash(i, 1, s + 20);
    const h = 0.8 * (hash(i, 2, s + 20) - 0.5) + (hash(i, 3, s + 20) < 0.3 ? Math.PI / 2 : 0);
    const l = 12 + 18 * hash(i, 4, s + 20);
    line(
      marks,
      x,
      y,
      x + Math.cos(h) * l,
      y + Math.sin(h) * l,
      MOON_SCRATCH,
      s + 30 + i,
      MOON_INK.scratch,
    );
  }
  for (let i = 0; i < DENTS; i++) {
    const x = 16 + (SIZE / 2 - 32) * hash(i, 0, s + 40) + (SIZE / 2) * (i & 1);
    const y = 20 + (SIZE - 40) * hash(i, 1, s + 40);
    const a0 = 2 * Math.PI * hash(i, 2, s + 40);
    arc(
      marks,
      x,
      y,
      4 + 3 * hash(i, 3, s + 40),
      a0,
      a0 + 2.2,
      MOON_SCRATCH,
      s + 45 + i,
      MOON_INK.dent,
    );
  }
  return [seams, marks];
};

/** Channel c of a texel mixed toward the ink, tinted by c, by the more of the seams' weight and the marks' (the marks hold their own strengths). */
const tinted = (c: number, ws: number, wm: number, to: number) =>
  inked(c, Math.max(ws, wm), to + (INK_SHADE * c - to) * INK_TINT);

/** Mixes layer `l` of `px` toward the ink by its two masks, the seams' at strength `a`; `paint(i, j)` scales a texel's colour first (a stripe). */
const draw = (
  px: Uint8ClampedArray,
  l: number,
  [seams, marks]: Ink[],
  a: number,
  paint?: (i: number, j: number, c: number) => number,
) => {
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const t = j * SIZE + i;
      const o = (l * SIZE * SIZE + t) * 4;
      for (let c = 0; c < 3; c++) {
        const v = paint ? px[o + c] * paint(i, j, c) : px[o + c];
        px[o + c] = tinted(v, seams.w[t] * a, marks.w[t], INK_RGB[c]);
      }
    }
  }
};

/** The hull's stripe: per column its foot and top (texels), swaying, soft over a texel. */
const stripe = () => {
  const lo = new Float32Array(SIZE);
  const hi = new Float32Array(SIZE);
  for (let i = 0; i < SIZE; i++) {
    const q = ((i + 0.5) / SIZE) * 8;
    lo[i] = (STRIPE[0] + STRIPE_SWAY * (2 * noise(q, 0, 611, 8) - 1)) * T;
    hi[i] = (STRIPE[1] + STRIPE_SWAY * (2 * noise(q, 1, 613, 8) - 1)) * T;
  }
  return (i: number, j: number, c: number) => {
    const y = j + 0.5;
    const k = clamp(y - lo[i] + 0.5) * clamp(hi[i] - y + 0.5);
    return 1 + (STRIPE_RGB[c] - 1) * k;
  };
};

/**
 * The shared layers with the base's strokes (data.ts): the hull's two panels of 1 by 2 m and its
 * stripe, the modules' 1 m panels. A copy: the other maps keep textures() as it is.
 */
export const drawnLayers = (): Uint8ClampedArray => {
  const px = textures().slice();
  const H = SIZE / 2;
  draw(px, TEX.HULL, panels([0, H], [0], HULL_RIVETS, 701), MOON_INK.hull, stripe());
  draw(px, TEX.CONCRETE, panels([0, H], [0, H], PANEL_RIVETS, 801), MOON_INK.panel);
  return px;
};
