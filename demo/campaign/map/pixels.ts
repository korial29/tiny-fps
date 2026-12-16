// A pixel buffer for building the map: flat colours set one pixel or one rectangle at a time, and
// sprites stamped from their letter grids. It becomes an ImageData once built.
import type { Sprite } from './sprites';

export interface Pixels {
  w: number;
  h: number;
  /** One colour a pixel, 0xAABBGGRR as ImageData lays out its bytes on a little-endian machine. */
  data: Uint32Array<ArrayBuffer>;
}

const packed = new Map<string, number>();

/** '#rrggbb' as a pixel word. */
export const pack = (hex: string): number => {
  let n = packed.get(hex);
  if (n === undefined) {
    const v = parseInt(hex.slice(1), 16);
    n = (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
    packed.set(hex, n);
  }
  return n;
};

export const pixels = (w: number, h: number): Pixels => ({ w, h, data: new Uint32Array(w * h) });

/** Sets a pixel; one off the buffer is dropped. */
export const set = (p: Pixels, x: number, y: number, hex: string) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && y >= 0 && x < p.w && y < p.h) {
    p.data[y * p.w + x] = pack(hex);
  }
};

/** Fills a rectangle, clipped to the buffer. */
export const rect = (p: Pixels, x: number, y: number, w: number, h: number, hex: string) => {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      set(p, x + i, y + j, hex);
    }
  }
};

/** Stamps a sprite's rows with its top left at (x, y), mirrored when `flip`. */
export const stamp = (
  p: Pixels,
  s: Pick<Sprite, 'legend'>,
  rows: readonly string[],
  x: number,
  y: number,
  flip = false,
) => {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[flip ? row.length - 1 - i : i];
      if (ch != '.') {
        set(p, x + i, y + j, s.legend[ch]);
      }
    }
  });
};

/** A fixed pseudo-random number in [0, 1) for a pixel and a seed: the map is the same each time. */
export const hash = (x: number, y: number, seed = 0): number => {
  let h =
    (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2246822519)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** The buffer as an ImageData, sharing its bytes. */
export const imageOf = (p: Pixels): ImageData =>
  new ImageData(new Uint8ClampedArray(p.data.buffer), p.w, p.h);
