import { pixelSize } from '../../options/pixel';
import { ART, MARGIN } from './data';

/**
 * The size the scene draws at for a canvas of w x h CSS pixels: one pixel to ART CSS pixels, rounded
 * (an odd side keeps its last half pixel). The pixel ratio plays no part: an art pixel is as big on
 * every screen.
 */
export const artSize = (w: number, h: number, art = ART): [number, number] => [
  Math.round(w / art),
  Math.round(h / art),
];

/**
 * The scene's target for that canvas (Targets.low): its art pixels at the Options tab's grain
 * (pixelSize(), read each frame: a change rebuilds the targets; `art` another, the comic look's) and MARGIN more past each side,
 * which the resolve's shift brings into view (turn.ts). An empty canvas draws nothing.
 */
export const drawnSize = (w: number, h: number, art = pixelSize()): [number, number] => {
  const [x, y] = artSize(w, h, art);
  return x && y ? [x + 2 * MARGIN, y + 2 * MARGIN] : [0, 0];
};
