// The jump's eye in first person (play/effects.ts plays it) and the reach's timing that the body
// shares (gait/leap.ts, body/leap.ts): kept apart from the body's clips (data.ts) so that the entry,
// which draws the eye, carries none of the body's rows, which load with the bodies.
import { EASE } from './clip';
import type { Clip } from './clip';

const { OUT, BACK, SMOOTH } = EASE;

/** Seconds before the floor the landing's reach starts, eased in to full as the feet get there. */
export const REACH = 0.28;

/**
 * The eye of a jump, over the camera's springs (effects.ts): the look's pitch (up positive), its
 * roll (right positive, to the side of the push, alternating from jump to jump), its yaw and the
 * eye's height (metres). A small look up with the push, past it and back down.
 */
export const EYE_LEAP: Clip = {
  at: [0, 0.08, 0.22, 0.42],
  keys: [
    [0, 0, 0, 0],
    [0.03, 0.012, 0.006, 0.012],
    [-0.006, -0.003, -0.002, 0],
    [0, 0, 0, 0],
  ],
  ease: [0, OUT, BACK, SMOOTH],
};
/**
 * A wall jump's eye over the jump's (the user, 2026-12-08: Mirror's Edge's), for a wall on the
 * right (mirrored for the left): the look's pitch, its roll away from the wall, which takes the
 * wall-run's lean past level a little as it unwinds, and its yaw toward the way the kick throws
 * the body; all back to nothing. The view's offset only: the aim stays.
 */
export const EYE_KICK: Clip = {
  at: [0, 0.08, 0.2, 0.45],
  keys: [
    [0, 0, 0],
    [0.03, 0.02, 0.05],
    [0.01, 0.045, 0.02],
    [0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH],
};

/** The eye before the floor (REACH): looking down a touch at where the feet go. */
export const EYE_REACH = [-0.035, 0, 0, 0];

/**
 * The roll out of a big drop (MODE.ROLL, the user, 2026-12-08: Mirror's Edge's), seconds from the
 * floor: the spin's share of a whole forward turn (0 to 1, played as a pitch of -2π, which the
 * body's tumble follows too: gait/land.ts), the look's pitch over it (down at the hands' plant,
 * then level), its roll toward the shoulder it goes over (a diagonal, never more) and the eye's
 * height. Quick through the turn and eased at both ends, so that it reads without a lurch.
 */
export const EYE_ROLL: Clip = {
  at: [0, 0.1, 0.25, 0.4, 0.65],
  keys: [
    [0, 0, 0, 0],
    [0, -0.5, 0.06, -0.22],
    [0.5, -0.3, 0.28, -0.32],
    [1, -0.22, 0.06, -0.14],
    [1, 0, 0, 0],
  ],
  ease: [0, OUT, EASE.IN, OUT, SMOOTH],
};

/**
 * A hard landing (MODE.HARD): the look down hard, toward the hand that slaps the floor, the eye
 * low, then up again over the stagger. A short shake rides on it (HARD_SHAKE).
 */
export const EYE_HARD: Clip = {
  at: [0, 0.07, 0.22, 0.45],
  keys: [
    [0, 0, 0],
    [-0.45, 0.05, -0.75],
    [-0.3, 0.03, -0.6],
    [0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, SMOOTH],
};
/** The hard landing's shake: radians of pitch and of roll, its frequency (Hz) and its decay (1/s). */
export const HARD_SHAKE = [0.03, 0.018, 9, 11];
