// The armour icons (the user, 2026-12-19): each class's piece in pixel art on a 2D canvas, drawn
// once and cached, as the rank insignia are (profile/insignia.ts): the art, then a dark outline
// round it. The grids hold materials, not colours: each pixel takes a tone of its material's ramp
// from where it stands in its patch, lit from the top left (the user, 2026-12-19: shaded pieces in
// an RPG inventory). A locked piece is its silhouette, filled flat, with a padlock over it. Each
// icon also comes halved, its pixels box-averaged once, for a screen too short for the full one.
import type { ArmorPiece } from '../../../shared/rank/data';
import { blend } from '../../shape/vec';
import {
  GLINT,
  GRAIN_EVERY,
  ICON,
  ICONS,
  LOCKED,
  MATERIALS,
  OUTLINE,
  PADLOCK,
  PADLOCK_SCALE,
  TONES,
} from './data';
import type { Material, Wearer } from './data';

/** The canvas's side: the grid and an outline pixel all round. */
export const ICON_SIDE = ICON + 2;

/** The halved icon's canvas side. */
export const HALF_SIDE = ICON / 2 + 2;

type Rgb = number[];

/**
 * A material's tones, darkest first (shadow, base, light, highlight, then the base's lighter and
 * darker grain), and whether it is metal.
 */
export type Ramp = [tones: Rgb[], metal: boolean];

const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const [DARK, WHITE] = [rgb(OUTLINE), [255, 255, 255]];

/** A material's ramp from its base (TONES). */
export const rampOf = ([base, metal]: Material): Ramp => {
  const c = rgb(base);
  return [
    [
      blend(c, DARK, TONES.SHADOW),
      c,
      blend(c, WHITE, TONES.LIGHT),
      blend(c, WHITE, TONES.HIGH),
      blend(c, WHITE, TONES.GRAIN),
      blend(c, DARK, TONES.GRAIN),
    ],
    metal,
  ];
};

/**
 * The colour of the pixel (x, y) of `art`, its materials' tones in `ramps`: a capital is its
 * material's shadow, '*' a glint. Else by its patch's edges (the pixels of another material, of
 * this one's shadow, or none): one open to the top left and closed to the bottom right is lit (a
 * metal's corner, open on two sides of three, takes the highlight), one open only to the bottom
 * right is in shadow, a pixel between both or inside the patch the base, which a metal grains; a
 * metal's lit rim runs two pixels deep.
 */
export const toneOf = (art: string[], x: number, y: number, ramps: Record<string, Ramp>): Rgb => {
  const ch = art[y][x];
  if (ch == '*') {
    return rgb(GLINT);
  }
  const m = ch.toLowerCase();
  const [tones, metal] = ramps[m];
  if (ch != m) {
    return tones[0];
  }
  const open = (dx: number, dy: number) => {
    const n = art[y + dy]?.[x + dx];
    // Another material, or this one's shadow (a seam, a lame's underside), is an edge: the pixel
    // under a seam catches the light, which bevels each lame.
    return n === undefined || (n != m && n != '*');
  };
  const lit = +open(0, -1) + +open(-1, 0) + +open(-1, -1);
  const dark = open(0, 1) || open(1, 0) || open(1, 1);
  const tone = dark
    ? lit
      ? 1
      : 0
    : lit
      ? metal && lit >= 2
        ? 3
        : 2
      : metal && (open(0, -2) || open(-2, 0))
        ? 2
        : 1;
  if (tone == 1 && metal) {
    const speck = (x * 37 + y * 61 + x * y) % GRAIN_EVERY;
    return tones[speck == 0 ? 4 : speck == GRAIN_EVERY >> 1 ? 5 : 1];
  }
  return tones[tone];
};

/** An icon's pixels, row by row: a colour, or undefined where empty. */
type Pixels = (Rgb | undefined)[][];

/** `who`'s `piece` as pixels, ICON square, the art centred upright: shaded, or the locked fill. */
const pixelsOf = (who: Wearer, piece: ArmorPiece, owned: boolean): Pixels => {
  const art = ICONS[who][piece];
  const ramps = Object.fromEntries(
    Object.entries(MATERIALS[who]).map(([m, mat]) => [m, rampOf(mat)]),
  );
  const fill = rgb(LOCKED.FILL);
  const top = (ICON - art.length) >> 1;
  return Array.from({ length: ICON }, (_, y) =>
    Array.from({ length: ICON }, (_, x) => {
      const ch = art[y - top]?.[x];
      return ch === undefined || ch == '.'
        ? undefined
        : owned
          ? toneOf(art, x, y - top, ramps)
          : fill;
    }),
  );
};

/**
 * The pixels halved: each 2 × 2 block averaged into one, kept where two or more of its pixels are
 * set (the browser's own smoothing would blur the outline and the padlock too).
 */
export const halve = (pixels: Pixels): Pixels =>
  Array.from({ length: pixels.length >> 1 }, (_, y) =>
    Array.from({ length: pixels.length >> 1 }, (_, x) => {
      const set = [0, 1, 2, 3]
        .map(i => pixels[2 * y + (i >> 1)][2 * x + (i & 1)])
        .filter(c => c !== undefined);
      return set.length < 2
        ? undefined
        : [0, 1, 2].map(k => set.reduce((sum, c) => sum + c[k], 0) / set.length);
    }),
  );

/**
 * The pixels framed by their outline, one pixel all round: an outline pixel in a curve's step (two
 * or more set neighbours across or up) takes some of their colour (TONES.AA), which smooths the
 * curve.
 */
export const outlined = (pixels: Pixels): Pixels => {
  const at = (x: number, y: number) => pixels[y]?.[x];
  const side = pixels.length + 2;
  return Array.from({ length: side }, (_, j) =>
    Array.from({ length: side }, (_, i) => {
      const [x, y] = [i - 1, j - 1];
      const own = at(x, y);
      if (own) {
        return own;
      }
      const near: Rgb[] = [];
      let touch = false;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const c = at(x + dx, y + dy);
          touch ||= c !== undefined;
          if (c && (dx == 0) != (dy == 0)) {
            near.push(c);
          }
        }
      }
      if (!touch) {
        return undefined;
      }
      return near.length < 2
        ? DARK
        : blend(
            DARK,
            [0, 1, 2].map(k => near.reduce((sum, c) => sum + c[k], 0) / near.length),
            TONES.AA,
          );
    }),
  );
};

const LOCK_SHADES: Record<string, string> = { s: LOCKED.SHACKLE, b: LOCKED.BODY, h: LOCKED.HOLE };

/** Sets the padlock over the bottom right of `framed` (an outlined icon), each pixel `scale` wide, in its own outline. */
const padlock = (framed: Pixels, scale: number) => {
  const side = framed.length;
  const size = PADLOCK.length * scale;
  const at = side - 1 - size;
  const shade = (x: number, y: number) => {
    const ch = PADLOCK[Math.floor(y / scale)]?.[Math.floor(x / scale)];
    return x < 0 || y < 0 || ch === undefined || ch == '.' ? undefined : rgb(LOCK_SHADES[ch]);
  };
  for (let y = -1; y <= size; y++) {
    for (let x = -1; x <= size; x++) {
      let near = false;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          near ||= shade(x + i, y + j) !== undefined;
        }
      }
      const c = shade(x, y) ?? (near ? DARK : undefined);
      if (c && at + y < side && at + x < side) {
        framed[at + y][at + x] = c;
      }
    }
  }
};

const canvases = new Map<string, HTMLCanvasElement | undefined>();
const urls = new Map<string, string>();

/**
 * The icon of `who`'s `piece`, owned or locked, full or halved, on a canvas, cached: draw it, never
 * write on it. Undefined without a 2D context.
 */
export const iconCanvas = (
  who: Wearer,
  piece: ArmorPiece,
  owned: boolean,
  half = false,
): HTMLCanvasElement | undefined => {
  const key = `${who}.${piece}.${owned}.${half}`;
  if (!canvases.has(key)) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    if (!g) {
      return undefined;
    }
    const full = pixelsOf(who, piece, owned);
    const framed = outlined(half ? halve(full) : full);
    if (!owned) {
      padlock(framed, half ? 1 : PADLOCK_SCALE);
    }
    const side = framed.length;
    c.width = c.height = side;
    const image = g.createImageData(side, side);
    framed.forEach((row, y) =>
      row.forEach((colour, x) => {
        if (colour) {
          image.data.set([...colour.map(Math.round), 255], (y * side + x) * 4);
        }
      }),
    );
    g.putImageData(image, 0, 0);
    canvases.set(key, c);
  }
  return canvases.get(key);
};

/** The icon as a data URL, cached (an <img> shows it), '' without a canvas. */
export const iconUrl = (who: Wearer, piece: ArmorPiece, owned: boolean, half = false): string => {
  const key = `${who}.${piece}.${owned}.${half}`;
  if (!urls.has(key)) {
    urls.set(key, iconCanvas(who, piece, owned, half)?.toDataURL() ?? '');
  }
  return urls.get(key)!;
};
