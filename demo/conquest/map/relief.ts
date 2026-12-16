// Volumes seen from high above and a little from the south: a lit top shifted up by the height,
// a shaded south face under it, and a shadow cast to the bottom right. Draw them north to south
// so the nearer ones cover the farther.
import type { Material } from './data';
import { hash, raise, set, tone } from './pixels';
import type { Pixels } from './pixels';

/** How the faces are lit: the top in full light, the south face in half shade. */
export const TOP = 0.88;
export const FACE = 0.3;

/**
 * A box of footprint (x, y, w, d) and height h: its top face drawn h pixels up, its south face
 * below it. `top` and `face` shift the two tones for variety; `lean` scales the drawn height,
 * `shadow` the cast shadow's length, both against h.
 */
export const prism = (
  p: Pixels,
  x: number,
  y: number,
  w: number,
  d: number,
  h: number,
  m: Material,
  top = 0,
  face = 0,
  lean = 1,
  shadow = 0.7,
) => {
  // A tall tower leans less than its height: the view is from high above.
  const tall = h;
  h = Math.round(h * lean);
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < w; i++) {
      const edge =
        w > 2 && d > 2 ? (i == 0 || j == 0 ? 0.14 : i == w - 1 || j == d - 1 ? -0.14 : 0) : 0;
      tone(p, x + i, y + j - h, m, TOP + top + edge + (hash(x + i, y + j, 21) - 0.5) * 0.1);
    }
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      // The face darkens towards the ground; its first row catches the light under the lip.
      const lip = j == 0 ? 0.12 : 0;
      tone(
        p,
        x + i,
        y + d - h + j,
        m,
        FACE + face + lip - (j / Math.max(1, h)) * 0.12 + (i == 0 ? 0.06 : 0),
      );
    }
  }
  // Shadows reach about two thirds of the height by default: the light is high.
  const cast = Math.ceil(tall * shadow);
  for (let j = -h; j < d; j++) {
    for (let i = 0; i < w; i++) {
      raise(p, x + i, y + j, cast);
    }
  }
};

/**
 * Arched openings in a south face whose ground line is `y`: dark from the floor to `h - 2` up,
 * rounded at the top, `w` wide.
 */
export const arch = (
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  m: Material,
  lvl = 0,
) => {
  for (let j = 0; j < h - 1; j++) {
    for (let i = 0; i < w; i++) {
      const top = j == h - 2;
      if (top && w > 2 && (i == 0 || i == w - 1)) {
        continue;
      }
      set(p, x + i, y - 1 - j, m, lvl);
    }
  }
};
