// The xenomorph's swim (after the swimming aliens of Alien Resurrection): an eel's, anguilliform.
// The body lies stretched out along the water, and a wave runs down it from the head to the tail's
// tip, small at the shoulders, larger through the pelvis and largest at the tip. This is the wave's
// shape, shared by the body's pose (swim.ts) and the tail's curve (bonesOf() in back.ts). No DOM.
import { TAU } from '../../../shared/physics';
import { LENGTH, NOSE, GROW } from './data';
export { STATION, LENGTH, NOSE, GROW, TOP, IDLE_RATE, FULL_RATE, IDLE_AMP, DRY } from './data';

/**
 * The swim as the tail takes it (bonesOf()): `w` how far it is in (0 out of the water, 1 all in),
 * `ph` the wave's phase in cycles, `amp` its strength (IDLE_AMP to 1), `rise` the tail's elevation
 * over the level (radians, up from the pelvis' plane laid flat behind it) and `pelvis` the pelvis'
 * own heading on the wave (heading()), which the tail's bends are taken from.
 */
export interface Wave {
  w: number;
  ph: number;
  amp: number;
  rise: number;
  pelvis: number;
}

/**
 * The heading of the body's line at the station `s` (STATION), radians to its left, at the wave's
 * phase `ph` and strength `amp`: the wave runs head to tail, its amplitude growing toward the tip.
 */
export const heading = (s: number, ph: number, amp: number): number =>
  amp * (NOSE + GROW * s * s) * Math.cos(TAU * (ph - s / LENGTH));
