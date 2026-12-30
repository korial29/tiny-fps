import { NATIVE, PIXEL_DEFAULT, pixelSize, sharper } from '../../options/pixel';
import { backing } from '../shots';
import { ART, MARGIN, NATIVE_PIXELS } from './data';

/** The most device pixels to a CSS pixel, as the canvas's in the other qualities (render/shots.ts backing()). */
const MOST = 2;

/**
 * The size the scene draws at for a canvas of w x h CSS pixels: one pixel to ART CSS pixels, rounded
 * (an odd side keeps its last half pixel). The pixel ratio plays no part: an art pixel is as big on
 * every screen, but in Ultra (native()).
 */
export const artSize = (w: number, h: number, art = ART): [number, number] => [
  Math.round(w / art),
  Math.round(h / art),
];

/**
 * In Ultra, the size of the canvas and of the picture drawn for w x h CSS pixels: the screen's own
 * device pixels, NATIVE_PIXELS at the most. None in the other qualities, nor where Ultra has nothing
 * to add (sharper()): it draws as High there.
 */
export const native = (w: number, h: number): [number, number] | undefined => {
  if (pixelSize() !== NATIVE || !sharper(w, h, devicePixelRatio)) {
    return undefined;
  }
  const k = Math.min(devicePixelRatio, MOST, Math.sqrt(NATIVE_PIXELS / (w * h || 1)));
  return artSize(w, h, 1 / k);
};

/** CSS pixels to an art pixel off Ultra's own resolution: the quality's, High's for Ultra. */
export const grain = () => pixelSize() || PIXEL_DEFAULT;

/**
 * The art pixels of w x h CSS pixels at the Options tab's grain, never more than the canvas has
 * (backing(), under MAX_PIXELS): High on a UHD screen at 100 % shaded 3840 x 2160 and showed
 * 1920 x 1080 of them, one in four, until 2026-12-29. Where High would pass it, High fills the
 * canvas and the others keep their ratio to High, so that the three stay apart (the user, 2026-12-29).
 */
const kept = (w: number, h: number): [number, number] => {
  const canvas = backing(w, h, devicePixelRatio);
  const [x, y] = w > canvas[0] || h > canvas[1] ? canvas : [w, h];
  return artSize(x, y, grain());
};

/**
 * The scene's target for that canvas (Targets.low): its art pixels at the Options tab's grain
 * (read each frame: a change rebuilds the targets), or the canvas's own in Ultra, and MARGIN more
 * past each side, which the resolve's shift brings into view (turn.ts). An empty canvas draws nothing.
 */
export const drawnSize = (w: number, h: number, art?: number): [number, number] => {
  const [x, y] = art ? artSize(w, h, art) : (native(w, h) ?? kept(w, h));
  return x && y ? [x + 2 * MARGIN, y + 2 * MARGIN] : [0, 0];
};

/**
 * How many of a picture's pixels, w of them over `css` CSS pixels, stand for one of High's: 1, or 2
 * in Ultra on a 2x screen. What the mode counts in art pixels (the lines' marks and creases, the
 * foes' line, the occlusion's bounds, the bloom, the least width of what glows) is as many times
 * more there, so it stays as large on the screen. Never under 1: Low and Medium keep their own.
 */
export const fineness = (w: number, css: number) => Math.max(1, Math.round(w / (css || 1)));
