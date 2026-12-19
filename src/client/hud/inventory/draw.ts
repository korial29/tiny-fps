// The armour icons (the user, 2026-12-19): each class's piece in pixel art on a 2D canvas, drawn
// once and cached, as the rank insignia are (profile/insignia.ts): a dark outline round the lit
// pixels, then the art. A locked piece is its silhouette, filled flat, with a padlock over it.
import type { ArmorPiece } from '../../../shared/rank/data';
import { ICON, ICONS, LOCKED, OUTLINE, PADLOCK, PADLOCK_AT, PALETTES } from './data';
import type { Wearer } from './data';

/** The canvas's side: the grid and an outline pixel all round. */
export const ICON_SIDE = ICON + 2;

type Paint = (x: number, y: number, c: string) => void;

/** Paints `art` at (ox, oy) of the canvas, outline first, each pixel's colour from `shade`. */
const stamp = (
  paint: Paint,
  art: string[],
  ox: number,
  oy: number,
  shade: (ch: string) => string,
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
    [...row].forEach((ch, x) => ch != '.' && paint(ox + x, oy + y, shade(ch))),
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
    const palette = PALETTES[who];
    const art = ICONS[who][piece];
    stamp(paint, art, 1, 1 + ((ICON - art.length) >> 1), ch => (owned ? palette[ch] : LOCKED.FILL));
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
