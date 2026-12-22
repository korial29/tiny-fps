// Where the rocket launcher's parts are (the user, 2026-12-04; restyled 2026-12-06 away from
// Unreal Tournament's), in metres.
// The builders work from the drum's axis: x right, `a` ahead of the collar's back face, z up. P()
// puts a point in the gun's space (x right, y up, forward -z; its origin the right hand's grip).
import { TAU } from '../../../shared/physics';
import { ROCKET_TUBES } from '../../../shared/rocket/constants';
import type { Vec3 } from '../../mesh';

/**
 * The drum's axis over the right hand's grip, and the collar's back face ahead of it. The grip is
 * 28 cm ahead of the body's back end (the user, 2026-12-22: it was 15, and on the shoulder the
 * tube's end pushed his head back off its sight): the tube rests on the shoulder, the hand before it.
 */
export const [AXIS_UP, AXIS_AHEAD] = [0.135, 0.07];
export const P = (x: number, a: number, z: number): Vec3 => [x, AXIS_UP + z, -AXIS_AHEAD - a];

/** The body's back end (behind the collar's back face) and the collar's front one. */
export const [BACK, COLLAR] = [-0.35, 0.074];
/** The drum: its barrels' circle, how far ahead its fins' tips are, and the barrel the trough feeds (radians from the right, up). */
export const DRUM = { ring: 0.064, tip: 0.295, feed: (232 * Math.PI) / 180 };
/** The turn from a barrel to the next. */
export const SIXTH = TAU / ROCKET_TUBES;

/** A rocket's radius and length, its nose counted, and how long the nose is. */
export const [ROCKET_W, ROCKET_LEN, NOSE] = [0.0195, 0.18, 0.026];
/**
 * Where a rocket's nose is, ahead of the collar's back face: the next one in the trough; one in its
 * barrel; one loaded for the volley, pushed up until it stands out; one not there yet, in the collar.
 */
export const REACH = { next: 0.006, seated: 0.224, loaded: 0.268, inside: 0.073 };

/** The middle of the drum's front: where a volley leaves from. */
export const ROCKET_MUZZLE: Vec3 = P(0, DRUM.tip, 0);
/**
 * The middle of the front grip, the left hand's: 26 cm ahead of the right one, a man's two-hand
 * spread on a shouldered tube (the user, 2026-12-22), hung under the drum from the collar's bar.
 */
export const ROCKET_FORE: Vec3 = [-0.035, -0.066, -0.26];
