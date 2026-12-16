// Small drawing shapes for the landmarks: outlined boxes lit from the left, discs and lines.
import { PAL } from './data';
import type { Pt } from './data';
import { rect, set } from './pixels';
import type { Pixels } from './pixels';

/** An outlined box: its left column lit, its right one shaded. */
export const box = (
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  light: string,
  dark: string,
) => {
  rect(p, x - 1, y - 1, w + 2, h + 2, PAL.outline);
  rect(p, x, y, w, h, fill);
  rect(p, x, y, 1, h, light);
  rect(p, x + w - 1, y, 1, h, dark);
};

/** A pointed roof over [x, x + w), its tip `h` pixels above `base`, outlined. */
export const roof = (
  p: Pixels,
  x: number,
  w: number,
  base: number,
  h: number,
  fill: string,
  light: string,
) => {
  const mid = (w - 1) / 2;
  for (let i = -1; i <= w; i++) {
    const top = Math.round(base - h * (1 - Math.abs(i - mid) / (mid + 1)));
    for (let y = top - 1; y < base; y++) {
      const inside = i >= 0 && i < w && y >= top;
      set(p, x + i, y, inside ? (i < mid ? light : fill) : PAL.outline);
    }
  }
};

/** A line one pixel wide, `width` pixels thick across, through the corners. */
export const line = (p: Pixels, path: readonly Pt[], hex: string, width = 1, out?: Pt[]) => {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const n = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a.x + ((b.x - a.x) * k) / (n || 1));
      const y = Math.round(a.y + ((b.y - a.y) * k) / (n || 1));
      for (let j = 0; j < width; j++) {
        set(p, x + j, y, hex);
        out?.push({ x: x + j, y });
      }
    }
  }
};
