// The xenomorph's swim (after the swimming aliens of Alien Resurrection): an eel's, anguilliform.
// The body lies stretched out along the water, and a wave runs down it from the head to the tail's
// tip, small at the shoulders, larger through the pelvis and largest at the tip. This is the wave's
// shape, shared by the body's pose (swim.ts) and the tail's curve (bonesOf() in back.ts). No DOM.
import { XENO_SWIM } from '../../../shared/constants/health';
import { TAU } from '../../../shared/physics';

/**
 * Where each part sits along the swimming body, as a share of its length from the head's crown (0)
 * to the tail's tip (1): the body is about 1 m to the coccyx, the tail 1.45 m past it.
 */
export const STATION = {
  head: 0.03,
  neck: 0.08,
  chest: 0.15,
  spine: 0.24,
  pelvis: 0.31,
  legs: 0.42,
  tail: 0.35,
};

/** The wave's length as a share of the body's: a little more than one wave on it at a time, an eel's. */
export const LENGTH = 0.8;

/** The bend's amplitude, radians, at the head and the share it grows by to the tip (squared along). */
export const [NOSE, GROW] = [0.07, 1.1];

/** The xenomorph's top swimming speed, m/s, that the wave is scaled to: faster than a man's SWIM_SPEED. */
export const TOP = XENO_SWIM;

/** Waves per second: treading water, and at TOP (about 0.6 of a body length gained per wave, an eel's). */
export const [IDLE_RATE, FULL_RATE] = [0.45, 2];

/** The wave's strength treading water, as a share of a full swim's: a smaller one keeps it alive. */
export const IDLE_AMP = 0.45;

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

/** No swim: the tail as on land. */
export const DRY: Wave = { w: 0, ph: 0, amp: 0, rise: 0, pelvis: 0 };

/**
 * The heading of the body's line at the station `s` (STATION), radians to its left, at the wave's
 * phase `ph` and strength `amp`: the wave runs head to tail, its amplitude growing toward the tip.
 */
export const heading = (s: number, ph: number, amp: number): number =>
  amp * (NOSE + GROW * s * s) * Math.cos(TAU * (ph - s / LENGTH));
