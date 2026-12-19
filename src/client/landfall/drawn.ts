// The beach's drawn strokes (data.ts, the user, 2026-12-19): Landfall's own copy of the shared
// layers (render/textures.ts), its metal and wood inked with the stroke kit (drawn/), made once
// when its chunk loads (Decor.layers). Colour only: the height in alpha stays, so the pixel mode's
// creases do not ink the strokes a second time.
import { hash } from '../../shared/maths/hash';
import { TEX } from '../../shared/types';
import { INK_RGB } from '../drawn/data';
import { arc, chip, dab, ink, line, rivets, stain, streak } from '../drawn/stroke';
import type { Ink } from '../drawn/stroke';
import { TILE } from '../render/constants';
import { SIZE, textures } from '../render/textures';
import {
  BEACH_INK,
  BEACH_SCRATCH,
  BEACH_SEAM,
  BEACH_SHADE,
  BEACH_TINT,
  DRIP,
  GRAIN,
  GRAIN_STROKES,
  KNOTS,
  KNOT_RINGS,
  PLANK_SEAM,
  PLATE_MARKS,
  PLATE_RIVETS,
  RUST_RGB,
  RUST_RUN,
  RUST_SHADE,
  RUST_TINT,
  RUST_WIDE,
  STEEL_DOWN,
  STEEL_MARKS,
  STEEL_RIVETS,
} from './data';

/** Texels a metre of the shared layers. */
const T = SIZE / TILE;

/** A tile's three masks: the seams and rivets, the light marks (scratches, chips: their strengths their own), the rust. */
type Masks = { seams: Ink; marks: Ink; rust: Ink };

/**
 * Metal: seams in ink down each x of `xs` (texels) and across each y of `ys`; a row of rivets
 * either side of the seams in `riveted` (off, pitch, radius in metres); then the tile's scratches,
 * chips beside its seams and rust running from them: along +y from a seam across y, else along
 * `down` (radians in the tile) from beside one down x.
 */
const metal = (
  xs: number[],
  ys: number[],
  riveted: number[],
  [off, pitch, r]: number[],
  marks: { scratches: number; chips: number; rust: number },
  down: number,
  s: number,
): Masks => {
  const m = { seams: ink(SIZE), marks: ink(SIZE), rust: ink(SIZE) };
  for (const x of xs) {
    line(m.seams, x, 0, x, SIZE, BEACH_SEAM, s + x);
  }
  for (const y of ys) {
    line(m.seams, 0, y, SIZE, y, BEACH_SEAM, s + 50 + y);
  }
  for (const x of riveted) {
    for (const side of [-1, 1]) {
      const at = x + side * off * T;
      rivets(m.seams, at, 0, at, SIZE, pitch * T, r * T, s + 3 * x + side);
    }
  }
  for (let i = 0; i < marks.scratches; i++) {
    // Kept off the seams' rivets by where they start; mostly across the tile, within 0.4 rad.
    const x = 8 + (SIZE / 2 - 16) * hash(i, 0, s + 20) + (SIZE / 2) * (i & 1);
    const y = SIZE * hash(i, 1, s + 20);
    const h = Math.PI / 2 + 0.8 * (hash(i, 2, s + 20) - 0.5);
    const l = 12 + 18 * hash(i, 3, s + 20);
    line(
      m.marks,
      x,
      y,
      x + Math.cos(h) * l,
      y + Math.sin(h) * l,
      BEACH_SCRATCH,
      s + 30 + i,
      BEACH_INK.scratch,
    );
  }
  for (let i = 0; i < marks.chips; i++) {
    // On a seam, a little to one side: paint knocked off its edge.
    const x =
      xs[i % xs.length] + (hash(i, 0, s + 60) < 0.5 ? -1 : 1) * (2 + 1.5 * hash(i, 1, s + 60));
    chip(
      m.marks,
      x,
      SIZE * hash(i, 2, s + 60),
      1.6 + 1.4 * hash(i, 3, s + 60),
      s + 61 + i,
      BEACH_INK.chip,
    );
  }
  for (let i = 0; i < marks.rust; i++) {
    // From under a seam across y; or, on a tile without one, from beside a seam down x, toward `down`.
    const along = ys.length == 0;
    const x = along ? xs[i % xs.length] + 2 * Math.cos(down) : 6 + (SIZE - 12) * hash(i, 0, s + 70);
    const y = along ? 8 + (SIZE - 16) * hash(i, 1, s + 70) : ys[i % ys.length] + 2;
    const l = RUST_RUN * T * (0.6 + 0.4 * hash(i, 2, s + 70));
    streak(m.rust, x, y, along ? down : Math.PI / 2, l, RUST_WIDE * T, DRIP, s + 71 + i);
  }
  return m;
};

/**
 * Wood (render/textures.ts WOOD: eight planks of 16 texels across y, each in pieces of 64 texels
 * along x from its own start): ink along each plank's seam and down its two butt joints, a few
 * grain strokes along it, and the tile's knots.
 */
const wood = (s: number): Masks => {
  const m = { seams: ink(SIZE), marks: ink(SIZE), rust: ink(SIZE) };
  const P = SIZE / 8;
  for (let r = 0; r < 8; r++) {
    const y = r * P;
    line(m.seams, 0, y + 0.7, SIZE, y + 0.7, PLANK_SEAM, s + r);
    // The texture's joints, where u * 2 + hash(r, 0, 8) * 2 is whole.
    const x0 = (((-SIZE * hash(r, 0, 8)) % SIZE) + SIZE) % SIZE;
    for (const x of [x0, x0 + SIZE / 2]) {
      line(m.seams, x + 0.5, y + 1, x + 0.5, y + P, PLANK_SEAM, s + 20 + r + x, 0.8);
    }
    for (let i = 0; i < GRAIN_STROKES; i++) {
      const gy = y + 4 + (P - 7) * hash(r, i, s + 40);
      const gx = SIZE * hash(r, i + 4, s + 40);
      const l = T * (0.4 + 0.7 * hash(r, i + 8, s + 40));
      line(
        m.marks,
        gx,
        gy,
        gx + l,
        gy + 1.5 * (hash(r, i + 12, s + 40) - 0.5),
        GRAIN,
        s + 41 + 9 * r + i,
        BEACH_INK.grain,
      );
    }
  }
  for (let i = 0; i < KNOTS; i++) {
    // In a plank's middle, clear of its seams; the second knot in the tile's other half.
    const r = Math.floor(4 * hash(i, 0, s + 80)) * 2 + (i & 1);
    const x = 10 + (SIZE - 20) * hash(i, 1, s + 80);
    const y = r * P + P / 2 + 0.5;
    dab(m.marks, x, y, 1.7, BEACH_INK.knot);
    KNOT_RINGS.forEach((ring, j) => {
      const a0 = 2 * Math.PI * hash(i, 2 + j, s + 80);
      arc(m.marks, x, y, ring * T, a0, a0 + 5, BEACH_SCRATCH, s + 85 + 3 * i + j, BEACH_INK.knot);
    });
  }
  return m;
};

/** Mixes layer `l` of `px` toward the ink by its seams at strength `a` and its marks, then toward rust. */
const draw = (px: Uint8ClampedArray, l: number, { seams, marks, rust }: Masks, a: number) => {
  stain(px, l, rust, BEACH_INK.rust, RUST_RGB, RUST_TINT, RUST_SHADE);
  // The more of the seams' and the marks' ink a texel, as the moon's base draws them (moonbase/drawn.ts).
  for (let t = 0; t < SIZE * SIZE; t++) {
    seams.w[t] = Math.max(seams.w[t] * a, marks.w[t]);
  }
  stain(px, l, seams, 1, INK_RGB, BEACH_TINT, BEACH_SHADE);
};

/**
 * The shared layers with the beach's strokes (data.ts): the plates (METAL, seams every metre),
 * the brushed steel (STEEL, standing seams every 50 cm, rivets on every other) and the planks
 * (WOOD). A copy: the other maps keep textures() as it is.
 */
export const drawnLayers = (): Uint8ClampedArray => {
  const px = textures().slice();
  const H = SIZE / 2;
  const Q = SIZE / 4;
  draw(
    px,
    TEX.METAL,
    metal([0, H], [0, H], [0, H], PLATE_RIVETS, PLATE_MARKS, 0, 901),
    BEACH_INK.plate,
  );
  // STEEL's seams lie over its first 3 % of each 50 cm (textures.ts): their middle, half a texel in.
  const steel = [0, Q, H, H + Q].map(x => x + 0.5);
  draw(
    px,
    TEX.STEEL,
    metal(steel, [], [steel[0], steel[2]], STEEL_RIVETS, STEEL_MARKS, STEEL_DOWN, 951),
    BEACH_INK.steel,
  );
  draw(px, TEX.WOOD, wood(981), 1);
  return px;
};
