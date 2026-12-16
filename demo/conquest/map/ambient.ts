// The map's ambient life, drawn each frame over the still world: glints on the sea, twinkling
// stars, windows going on and off, flickering lava, blinking beacons, the rift's swirl, embers.
import { PAL } from './data';
import { hash } from './pixels';
import { world } from './world';

/** Ambient life: glints on the sea, twinkling stars, windows going on and off, flickering lava. */
export const ambient = (g: CanvasRenderingContext2D, t: number) => {
  const w = world();
  w.glints.forEach((p, i) => {
    const phase = (t * 0.7 + hash(i, 1)) % 1;
    if (phase < 0.18) {
      g.fillStyle = PAL.shimmer;
      g.fillRect(p.x + (phase < 0.09 ? 0 : 1), p.y, 2, 1);
    }
  });
  w.stars.forEach((p, i) => {
    if (hash(i, Math.floor(t * 3 + hash(i, 2) * 3), 3) < 0.2) {
      g.fillStyle = PAL.starDim;
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  w.windows.forEach((p, i) => {
    if (hash(i, Math.floor(t * 0.6 + hash(i, 4) * 5), 5) < 0.12) {
      g.fillStyle = PAL.windowOff;
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  g.fillStyle = PAL.lavaHi;
  w.lava.forEach((p, i) => {
    if (hash(i, Math.floor(t * 5), 6) < 0.25) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  // Beacons blink once a second, each at its own time.
  g.fillStyle = PAL.beacon;
  w.beacons.forEach((p, i) => {
    if ((t + hash(i, 7)) % 1 < 0.35) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  // The rift's highlights swirl round its rim.
  g.fillStyle = PAL.swirl;
  w.swirl.forEach(p => {
    if (Math.cos(p.a * 2 - t * 1.6) > 0.94) {
      g.fillRect(p.x, p.y, 1, 1);
    }
  });
  // Embers rise from the lava and fade.
  g.fillStyle = PAL.ember;
  w.embers.forEach((p, i) => {
    const k = (t * 0.4 + hash(i, 8)) % 1;
    if (k < 0.8) {
      g.fillRect(p.x + Math.round(Math.sin(t * 2 + i) * 1.2), p.y - Math.round(k * 14), 1, 1);
    }
  });
};
