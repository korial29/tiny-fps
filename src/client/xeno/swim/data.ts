import { XENO_SWIM } from '../../../shared/constants/health';
import type { Wave } from './wave';
// The xenomorph's swim as numbers (swim.ts and wave.ts play it): metres, seconds and radians unless said.

/**
 * The trunk's tilt from upright, radians: swimming, near flat on the water (its head a little up),
 * and treading water, hung at a slant. The look's pitch tips it further: down into a dive.
 */
export const [FLAT, SLANT, DIVE] = [1.45, 0.85, 0.7];
/** The speed, m/s, from which it swims stretched out: under it, it hangs more upright, treading water. */
export const LAID = 2.5;
/** How far the pelvis sits behind the player's place, swimming and treading water (metres): the chest over it. */
export const BACK = [0.38, 0.12];
/** The pelvis' height off its rest, swimming and treading water: the back awash, the head out treading. */
export const HIGH = [0.02, -0.22];
/** The tail's elevation over the level, swimming and treading water (radians): trailing flat, hanging. */
export const RISE = [0.04, -0.55];
/** The face's pitch under the level (radians): it looks a little down ahead, the long skull leading. */
export const FACE = 0.35;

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

/** No swim: the tail as on land. */
export const DRY: Wave = { w: 0, ph: 0, amp: 0, rise: 0, pelvis: 0 };
