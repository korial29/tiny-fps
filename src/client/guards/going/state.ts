// Where the teleport of the guards' chief is, told each frame by its scene (caves/cast/escape.ts) and worked out from the scene's clock
// alone: whoever comes in the middle of it, or skips it, has it as everyone. Read by the pass (pass.ts), which forgets it once drawn.
import { LIGHT } from '../../render/lights';
import type { Light } from '../../render/lights';
import type { Vec3 } from '../../mesh';
import { GOING as G } from '../data/going';

export const going = {
  /** Told since the pass last read it. */
  on: false,
  /** Seconds since he is gone; under 0 before. */
  t: 0,
  /** The ground under him. */
  at: [0, 0, 0] as Vec3,
};

const share = (x: number) => Math.min(1, Math.max(0, x));
/** How far the field has gathered at `t`, 0 to 1. */
export const gathered = (t: number): number => share((t + G.gathers) / G.gathers);
/** How many times over a line has been drawn in by `t`: ever quicker. */
export const drawnIn = (t: number): number => {
  const s = gathered(t) * G.gathers;
  return s * (G.pace[0] + G.pace[1] * s);
};
/** How far he has fallen in on himself at `t`, 0 to 1: slowly first, as if he held. */
export const folded = (t: number): number => share((t + G.folds) / G.folds) ** 1.7;
/** Whether anything of it is to be seen at `t`. */
export const seenGoing = (t: number): boolean => t > -G.gathers && t < G.over;

/** This frame's: he is on the ground at (x, y, z), `t` seconds after he is gone. */
export const tellGoing = (t: number, x: number, y: number, z: number): void => {
  going.on = seenGoing(t);
  going.t = t;
  [going.at[0], going.at[1], going.at[2]] = [x, y, z];
};

/** How his light beats at `t`, round 1: ever quicker, still once he falls in. */
export const beat = (t: number): number =>
  1 + G.beats * Math.sin(Math.PI * drawnIn(t)) * (1 - folded(t));
/** How much of the daylight he has drunk at `t`, 0 to 1: the burst gives it back. */
export const drunk = (t: number): number =>
  t < 0 ? G.drinks * gathered(t) ** 0.8 * (1 - folded(t) ** 2) : 0;

const light: Light = {
  ...{ kind: LIGHT.POINT, p: [0, 0, 0], d: [0, -1, 0], cone: 0 },
  ...{ range: 1, color: [0, 0, 0], shadow: false },
};
/** Its light at `t`, he facing `side` (radians from +z to +x) on the ground at (x, y, z): the same object each time, none once it is out. */
export const goingLight = (
  t: number,
  x: number,
  y: number,
  z: number,
  side: number,
): Light | undefined => {
  if (!seenGoing(t)) {
    return undefined;
  }
  const { ahead, up, reach, rgb, white, full, burst, dies, left, fades } = G.light;
  const fold = folded(t);
  // The burst, and how much of it is left.
  const flash = t < 0 ? fold ** 3 : Math.exp(-dies * t);
  const k =
    t < 0 ? full * gathered(t) ** 1.4 * beat(t) : left * Math.exp(-fades * t) * (1 - t / G.over);
  // Before him, or his front were dark; then where he is no more.
  const out = ahead * (1 - fold);
  light.p[0] = x + out * Math.sin(side);
  light.p[1] = y + up + (G.heart - up) * fold;
  light.p[2] = z + out * Math.cos(side);
  light.range = reach[0] + (reach[1] - reach[0]) * flash;
  for (let i = 0; i < 3; i++) {
    light.color[i] = rgb[i] * k + white[i] * burst * flash;
  }
  return light;
};
