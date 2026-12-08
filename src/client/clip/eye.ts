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
/** The eye before the floor (REACH): looking down a touch at where the feet go. */
export const EYE_REACH = [-0.035, 0, 0, 0];
