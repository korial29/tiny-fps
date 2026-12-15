import { ART } from './data';

/**
 * The size the scene draws at for a canvas of w x h CSS pixels: one pixel to ART CSS pixels, rounded
 * (an odd side keeps its last half pixel). The pixel ratio plays no part: an art pixel is as big on
 * every screen. Targets.low.
 */
export const artSize = (w: number, h: number, art = ART): [number, number] => [
  Math.round(w / art),
  Math.round(h / art),
];
