// The armour icons (the user, 2026-12-19): each class's piece in pixel art on a 2D canvas, drawn
// once and cached, as the rank insignia are (profile/insignia.ts): a dark outline round the lit
// pixels, then the art. The grids hold materials, not colours: each pixel takes a tone of its
// material's ramp from where it stands in its patch, lit from the top left (the user, 2026-12-19:
// shaded pieces in an RPG inventory). A locked piece is its silhouette, filled flat, with a
// padlock over it.
import type { ArmorPiece } from '../../../shared/rank/data';
import { blend } from '../../shape/vec';
import { GLINT, ICON, ICONS, LOCKED, MATERIALS, OUTLINE, PADLOCK, PADLOCK_AT, TONES } from './data';
import type { Material, Wearer } from './data';

/** The canvas's side: the grid and an outline pixel all round. */
export const ICON_SIDE = ICON + 2;

type Paint = (x: number, y: number, c: string) => void;

/** A material's tones, darkest first (shadow, base, light, highlight), and whether it is metal. */
export type Ramp = [tones: string[], metal: boolean];

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const css = (c: number[]) => `rgb(${c.map(Math.round).join()})`;

/** A material's ramp from its base (TONES). */
export const rampOf = ([base, metal]: Material): Ramp => {
  const c = rgb(base);
  const [dark, white] = [rgb(OUTLINE), [255, 255, 255]];
  return [
    [
      css(blend(c, dark, TONES.SHADOW)),
      base,
      css(blend(c, white, TONES.LIGHT)),
      css(blend(c, white, TONES.HIGH)),
    ],
    metal,
  ];
};

/**
 * The colour of the pixel (x, y) of `art`, its materials' tones in `ramps`: a capital is its
 * material's shadow, '*' a glint. Else by its patch's edges (the pixels of another material or
 * none): one open to the top left and closed to the bottom right is lit (a metal's corner, open on
 * two sides of three, takes the highlight), one open only to the bottom right is in shadow, a
 * pixel between both or inside the patch the base; a metal's lit rim runs two pixels deep.
 */
export const toneOf = (art: string[], x: number, y: number, ramps: Record<string, Ramp>) => {
  const ch = art[y][x];
  if (ch == '*') {
    return GLINT;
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
  return tones[
    dark
      ? lit
        ? 1
        : 0
      : lit
        ? metal && lit >= 2
          ? 3
          : 2
        : metal && (open(0, -2) || open(-2, 0))
          ? 2
          : 1
  ];
};

/** Paints `art` at (ox, oy) of the canvas, outline first, each pixel's colour from `shade`. */
const stamp = (
  paint: Paint,
  art: string[],
  ox: number,
  oy: number,
  shade: (ch: string, x: number, y: number) => string,
) => {
  const lit = (x: number, y: number) => (art[y]?.[x] ?? '.') != '.';
  for (let y = -1; y <= art.length; y++) {
    for (let x = -1; x <= art[0].length; x++) {
      let near = false;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          near ||= lit(x + i, y + j);
        }
      }
      if (!lit(x, y) && near) {
        paint(ox + x, oy + y, OUTLINE);
      }
    }
  }
  art.forEach((row, y) =>
    [...row].forEach((ch, x) => ch != '.' && paint(ox + x, oy + y, shade(ch, x, y))),
  );
};

const LOCK_SHADES: Record<string, string> = { s: LOCKED.SHACKLE, b: LOCKED.BODY, h: LOCKED.HOLE };

const canvases = new Map<string, HTMLCanvasElement | undefined>();
const urls = new Map<string, string>();

/** The icon of `who`'s `piece`, owned or locked, on a canvas, cached: draw it, never write on it. Undefined without a 2D context. */
export const iconCanvas = (
  who: Wearer,
  piece: ArmorPiece,
  owned: boolean,
): HTMLCanvasElement | undefined => {
  const key = `${who}.${piece}.${owned}`;
  if (!canvases.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = ICON_SIDE;
    const g = c.getContext('2d');
    if (!g) {
      return undefined;
    }
    const paint: Paint = (x, y, colour) => {
      if (x >= 0 && y >= 0 && x < ICON_SIDE && y < ICON_SIDE) {
        g.fillStyle = colour;
        g.fillRect(x, y, 1, 1);
      }
    };
    const art = ICONS[who][piece];
    const ramps = Object.fromEntries(
      Object.entries(MATERIALS[who]).map(([m, mat]) => [m, rampOf(mat)]),
    );
    stamp(paint, art, 1, 1 + ((ICON - art.length) >> 1), (_, x, y) =>
      owned ? toneOf(art, x, y, ramps) : LOCKED.FILL,
    );
    if (!owned) {
      stamp(paint, PADLOCK, PADLOCK_AT[0], PADLOCK_AT[1], ch => LOCK_SHADES[ch]);
    }
    canvases.set(key, c);
  }
  return canvases.get(key);
};

/** The icon as a data URL, cached (an <img> shows it), '' without a canvas. */
export const iconUrl = (who: Wearer, piece: ArmorPiece, owned: boolean): string => {
  const key = `${who}.${piece}.${owned}`;
  if (!urls.has(key)) {
    urls.set(key, iconCanvas(who, piece, owned)?.toDataURL() ?? '');
  }
  return urls.get(key)!;
};
