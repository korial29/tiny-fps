// The plasma pistol's tuned numbers (its hull, grip and strips), read by its builders; the hold stays in constants.ts.
import type { Station } from '../loft';
import type { GripRing } from './grip';
/** The battery's foot seated, forward and up (reload.ts's SEAT), and its way up the grip. */
export const FOOT = [-0.0434, -0.0868];
/** The lip round the mouth of the battery's seat: how far up from the battery's foot, and its radius. */
export const LIP = [
  [0.017, 0.0168],
  [0.0195, 0.0198],
  [0.031, 0.0202],
];

/** Up the grip, forward and up: the battery's way in (reload.ts's UP_GRIP), and across it toward its front. */
export const GRIP_UP = [0.447, 0.894];
export const GRIP_FRONT = [0.894, -0.447];
/**
 * Near: from inside the lower shell, a fillet out of it, the finger grooves on the front (the
 * little, ring and middle fingers; the index on the trigger above them), the palm swell on the
 * back, then the beavertail flaring back and up into the body over the web of the hand. The
 * battery (1.6 cm round, up to 5 mm under the origin) stays inside.
 */
export const GRIP: GripRing[] = [
  [-0.07, 0.023, 0.018, 0.023],
  [-0.06, 0.023, 0.0195, 0.021],
  [-0.051, 0.0195, 0.0185, 0.0188],
  [-0.042, 0.0172, 0.017, 0.018],
  [-0.031, 0.0175, 0.0178, 0.0186],
  [-0.02, 0.0182, 0.017, 0.0195],
  [-0.008, 0.0195, 0.0192, 0.0204],
  [0.004, 0.0193, 0.0175, 0.0207],
  [0.017, 0.0191, 0.019, 0.0202],
  [0.032, 0.0192, 0.0174, 0.0196],
  [0.046, 0.0215, 0.0178, 0.0214],
  [0.058, 0.0265, 0.0192, 0.027],
  [0.072, 0.032, 0.021, 0.033],
  [0.086, 0.032, 0.019, 0.03],
];
/** How far under the grip's first ring its foot closes. */
export const POMMEL = 0.004;
/** Far: the same outline without its grooves. */
export const GRIP_FAR: GripRing[] = [
  [-0.07, 0.023, 0.018, 0.023],
  [-0.051, 0.0225, 0.0195, 0.019],
  [0, 0.0194, 0.0182, 0.0202],
  [0.046, 0.0215, 0.0178, 0.0214],
  [0.064, 0.029, 0.02, 0.03],
  [0.086, 0.032, 0.019, 0.03],
];
/** The grooves across each flank of the grip, up it: where, and how far round toward front and back. */
export const RIBS = [-0.038, -0.025, -0.012, 0.001, 0.014, 0.027];
export const RIB = { w: 0.0007, d: 0.0095, out: 0.0005 };
/**
 * The trigger: a blade curving down and back from under the body, in front of the grip, where
 * the index lies: forward, up, half width, half thickness, as a tube's stations.
 */
export const TRIGGER: [number, number, number, number][] = [
  [0.0465, 0.066, 0.0045, 0.0037],
  [0.0445, 0.044, 0.0048, 0.0036],
  [0.0415, 0.027, 0.0042, 0.003],
  [0.0375, 0.014, 0.0034, 0.0024],
];

/**
 * The hull's stations, forward, up, half width, half height (loft.ts): round the grip's foot and
 * the battery's mouth as wide as the grip needs; ahead of it a slim blade (the user, 2026-12-06:
 * the crescent under the gun finer and more discreet), half as thick.
 */
export const HULL: Station[] = [
  [-0.05, -0.02, 0, 0],
  [-0.045, -0.025, 0.018, 0.012],
  [-0.025, -0.052, 0.032, 0.018],
  [0.01, -0.066, 0.025, 0.0145],
  [0.06, -0.06, 0.019, 0.012],
  [0.11, -0.04, 0.015, 0.0105],
  [0.16, 0, 0.011, 0.0085],
  [0.2, 0.04, 0.0068, 0.006],
  [0.222, 0.065, 0, 0],
];

/** The strips' cyan: dimmer than the emitter's, still over 1 so it blooms a little. */
export const STRIP_GLOW = 0.7;
