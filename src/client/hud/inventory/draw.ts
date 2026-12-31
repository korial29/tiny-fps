// The armour icons (the user, 2026-12-31: his own pictures, art.ts): each class's piece in pixel art on
// a 2D canvas, drawn once and cached, as the rank insignia are (profile/insignia.ts). A locked piece is
// its silhouette, filled flat inside a dark line, with a padlock over it. Each icon also comes halved,
// its pixels box-averaged once, for a screen too short for the full one.
import type { ArmorPiece } from '../../../shared/rank/data';
import { ART } from './art';
import type { Art } from './art';
import { ICON_SIDE, LOCKED, OUTLINE, PADLOCK, PADLOCK_SCALE } from './data';
import type { Wearer } from './data';

/** The halved icon's canvas side. */
export const HALF_SIDE = ICON_SIDE / 2;

type Rgb = number[];

const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const DARK = rgb(OUTLINE);

/** An icon's pixels, row by row: a colour, or undefined where empty. */
type Pixels = (Rgb | undefined)[][];

/** An icon's art as pixels, ICON_SIDE square. */
export const pixelsOf = ([palette, rows]: Art): Pixels => {
  const colours = palette.match(/.{6}/g)!.map(c => rgb(`#${c}`));
  return rows
    .split('|')
    .map(row => Array.from({ length: ICON_SIDE }, (_, x) => colours[row.charCodeAt(x) - 97]));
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

/** The icon's shape filled flat (LOCKED.FILL), its rim dark. */
export const silhouette = (pixels: Pixels): Pixels => {
  const fill = rgb(LOCKED.FILL);
  return pixels.map((row, y) =>
    row.map(
      (c, x) =>
        c && (row[x - 1] && row[x + 1] && pixels[y - 1]?.[x] && pixels[y + 1]?.[x] ? fill : DARK),
    ),
  );
};

const LOCK_SHADES: Record<string, string> = { s: LOCKED.SHACKLE, b: LOCKED.BODY, h: LOCKED.HOLE };

/** Sets the padlock over the bottom right of `framed` (an icon), each pixel `scale` wide, in its own outline. */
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
    const full = pixelsOf(ART[who][piece]);
    let framed = half ? halve(full) : full;
    if (!owned) {
      framed = silhouette(framed);
      padlock(framed, half ? PADLOCK_SCALE.HALF : PADLOCK_SCALE.FULL);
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
