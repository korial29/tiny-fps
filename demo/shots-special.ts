// What the special attacks of the guards' chief leave (Fly.special, src/client/guards/specials/), standing where a camera has
// it, by the page's clock. A tree from before them draws nothing.
import type * as Clock from '../src/client/guards/specials/clock';
import type * as Draw from '../src/client/guards/specials/draw';
import type { Out } from '../src/client/verts';
import type { Fly } from './shots-types';

const [clock] = Object.values(
  import.meta.glob<typeof Clock>('../src/client/guards/specials/clock.ts', { eager: true }),
);
const [draw] = Object.values(
  import.meta.glob<typeof Draw>('../src/client/guards/specials/draw.ts', { eager: true }),
);

/** Draws the camera's rings and crescents, `t` seconds after the reset; nothing to draw without any. */
export const specialDraw = ({ special }: Fly, t: number): ((v: Out) => void) | undefined => {
  if (!special || !clock || !draw) {
    return undefined;
  }
  const on = <T extends { t: number }>(all: readonly T[] = []) =>
    all.map(r => ({ ...r, t: r.t + Math.round(60 * t) }));
  return v => {
    const { rings, blades } = special;
    const none = { hp: 1, of: 1, act: 0, t: 0, low: false };
    clock.tellDuel({ ...none, rings: on(rings), blades: on(blades) }, 0);
    draw.drawSpecials(v);
    clock.tellDuel(undefined, 0);
  };
};
