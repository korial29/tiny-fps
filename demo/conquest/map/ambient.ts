// The map's ambient life, drawn each frame over the still world: glints on the sea, twinkling
// stars, windows going on and off, flickering lava and the embers it throws.
import { PAL } from './data';
import { hash } from './pixels';
import type { Spots } from './world';

/** Every so many of the lava's spots throws an ember. */
const EMBER_EVERY = 14;

export const ambient = (g: CanvasRenderingContext2D, w: Spots, t: number) => {
  g.fillStyle = PAL.shimmer;
  w.glints.forEach((p, i) => {
    const phase = (t * 0.5 + hash(i, 1)) % 1;
    if (phase < 0.16) {
      g.fillRect(p.x + (phase < 0.08 ? 0 : 1), p.y, 2, 1);
    }
  });
  g.fillStyle = PAL.starDim;
  w.stars.forEach((p, i) => {
    if (hash(i, Math.floor(t * 3 + hash(i, 2) * 3), 3) < 0.2) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  g.fillStyle = PAL.windowOff;
  w.windows.forEach((p, i) => {
    if (hash(i, Math.floor(t * 0.6 + hash(i, 4) * 5), 5) < 0.14) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  g.fillStyle = PAL.lavaHi;
  w.lava.forEach((p, i) => {
    if (hash(i, Math.floor(t * 5), 6) < 0.25) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  // Embers rise from the lava and fade.
  g.fillStyle = PAL.ember;
  for (let i = 0; i < w.lava.length; i += EMBER_EVERY) {
    const p = w.lava[i];
    const k = (t * 0.25 + hash(i, 8)) % 1;
    g.globalAlpha = 1 - k;
    g.fillRect(Math.round(p.x + Math.sin(k * 7 + i) * 3), Math.round(p.y - k * 22), 1, 1);
  }
  g.globalAlpha = 1;
};
