// The territories' colours over the world: each one a dithered wash of its owner's colour inside a
// border of that colour, a neutral one only its dark border line. Pure: the overlay is a plain
// RGBA buffer the drawing puts on a canvas.
import { FACTION_COLOURS, NEUTRAL } from '../../../src/client/conquest/data';
import { H, TINT, W } from './data';
import type { Areas } from './territories';

export type Rgba = [number, number, number, number];

const parsed = new Map<string, [number, number, number]>();

/** A colour's channels, parsed once per colour: the overlay asks for them at every pixel. */
export const rgb = (hex: string): [number, number, number] => {
  let c = parsed.get(hex);
  if (!c) {
    const v = parseInt(hex.slice(1), 16);
    c = [v >> 16, (v >> 8) & 255, v & 255];
    parsed.set(hex, c);
  }
  return c;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const OUTLINE = rgb(TINT.outline);

/**
 * The overlay at a pixel of a territory held by `owner` (a faction or NEUTRAL), `depth` pixels
 * in from its edge: an owned one's 2-pixel border in its colour, the shade inside it, then a wash
 * over the whole territory, dithered between two strengths so the art reads through; a neutral
 * one only a grey dashed line, no tint. Undefined where the world shows untouched.
 */
export const tintAt = (owner: number, depth: number, x: number, y: number): Rgba | undefined => {
  const f = FACTION_COLOURS[owner];
  if (owner == NEUTRAL || !f) {
    if (depth > 0) {
      return undefined;
    }
    const dash = ((x + y) >> 1) % 3 != 0;
    return dash ? [...rgb(TINT.neutral), TINT.neutralLine] : [...OUTLINE, TINT.neutralGap];
  }
  if (depth < TINT.border) {
    return [...rgb(f.main), 255];
  }
  if (depth == TINT.border) {
    return [...rgb(f.dark), TINT.shade];
  }
  const t = BAYER[(y & 3) * 4 + (x & 3)];
  const [hi, lo, share] = depth < TINT.band ? TINT.edgeWash : TINT.veil;
  return [...rgb(f.main), t < share ? hi : lo];
};

/** A blank overlay: the whole map, every pixel clear. */
export const overlay = (): ImageData => new ImageData(W, H);

/** The depth classes the tint tells apart: the border's pixels, the shade, the band, the veil. */
const CLASSES = TINT.border + 3;
const classOf = (depth: number) =>
  depth <= TINT.border ? depth : depth < TINT.band ? TINT.border + 1 : TINT.border + 2;
const DEPTHS = [...Array.from({ length: TINT.border + 2 }, (_, i) => i), TINT.band];

const tables = new Map<number, Uint32Array>();

/** An owner's tint as packed RGBA words by depth class and dither cell, made once: no garbage a frame. */
const tableOf = (owner: number): Uint32Array => {
  let t = tables.get(owner);
  if (!t) {
    t = new Uint32Array(CLASSES * 16);
    for (let c = 0; c < CLASSES; c++) {
      for (let k = 0; k < 16; k++) {
        const v = tintAt(owner, DEPTHS[c], k & 3, k >> 2);
        // ImageData's bytes are R, G, B, A: little-endian words hold them backwards.
        t[c * 16 + k] = v ? ((v[3] << 24) | (v[2] << 16) | (v[1] << 8) | v[0]) >>> 0 : 0;
      }
    }
    tables.set(owner, t);
  }
  return t;
};

/** Paints territory `i` held by `owner` into the overlay; `owner` may be a function of the pixel. */
export const paint = (
  img: ImageData,
  areas: Areas,
  i: number,
  owner: number | ((k: number) => number),
) => {
  const words = new Uint32Array(img.data.buffer);
  const fixed = typeof owner == 'number' ? tableOf(owner) : undefined;
  for (const k of areas.cells[i]) {
    const t = fixed ?? tableOf((owner as (k: number) => number)(k));
    const x = k % W;
    const y = (k / W) | 0;
    words[k] = t[classOf(areas.depth[k]) * 16 + (y & 3) * 4 + (x & 3)];
  }
};
