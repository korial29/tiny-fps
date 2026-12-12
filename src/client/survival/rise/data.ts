// The zombie's rise from the body, as the client draws it (rise.ts, phases.ts; the user, 2026-12-12,
// round 5).
import { JOINT as J } from '../../rig';

/**
 * Without the victim's body as last drawn (a player who came in after the kill): the standing pose
 * laid on its back, the pelvis LAID_HIPS metres over the floor, LAID_TILT radians back.
 */
export const LAID_HIPS = 0.14;
export const LAID_TILT = Math.PI / 2;

/** Seconds into the rise a finger twitches at and takes, and how far it curls. */
export const TWITCH = { at: 0.42, over: 0.32, curl: 0.4 };
/** The fingers flat on the floor as he pushes up. */
export const PRESS_CURL = 0.15;
/**
 * The fits (phases.ts): the spasms of the back, [tick, ticks, share], each bending the loins and
 * the chest back by ARCH radians, the thighs after them; the head lolling, LOLL radians aside and nodding.
 */
export const SPASMS = [
  [3, 20, 0.7],
  [20, 18, 0.9],
  [36, 22, 1.1],
] as const;
export const ARCH = [0.25, 0.42, 0.35];
export const LOLL = [0.45, 0.25];
/**
 * Each limb thrown out at its own beat: [joint, about x (0) or z (1), radians, the fits' tick it
 * starts on, the ticks it takes], and again, weaker, ECHO of that later.
 */
export const JERKS: readonly (readonly [number, number, number, number, number])[] = [
  [J.ARM_L, 1, -1, 6, 14],
  [J.ARM_R, 0, -1.1, 15, 12],
  [J.FOREARM_R, 0, 1.2, 9, 12],
  [J.FOREARM_L, 0, 1.2, 24, 10],
  [J.THIGH_L, 0, 0.7, 11, 18],
  [J.SHIN_L, 0, -1, 13, 18],
  [J.THIGH_R, 0, 0.7, 27, 17],
  [J.SHIN_R, 0, -1, 28, 17],
  [J.HAND_L, 1, 0.9, 17, 8],
  [J.HAND_R, 1, -0.9, 28, 8],
];
export const ECHO = [2.1, 0.6];
/** Seconds before the fits' end the get-up starts in: the last spasm throws it over. */
export const LEAD = 0.25;
/**
 * The get-up's keys by its share `u`: the pelvis `y` metres over the floor and `ahead` of the knee
 * it gets up on, `pitch`ed forward off upright, the loins, chest, neck and head bent forward
 * (`bend`), radians. Rolled onto its face; the chest pushed up off the floor, the elbows locked,
 * the head hanging; pushed back onto its knees, the trunk level; on its legs, the trunk hanging.
 * Then the gait's own pose.
 */
export const GETUP = [
  { u: 0.3, y: 0.23, ahead: 0.42, pitch: 1.5, bend: [-0.15, -0.2, 0.1, 0.1] },
  { u: 0.46, y: 0.335, ahead: 0.36, pitch: 1.27, bend: [-0.14, -0.14, 0.4, 0.4] },
  { u: 0.62, y: 0.59, ahead: 0.08, pitch: 0.78, bend: [0.35, 0.35, 0.35, 0.35] },
  { u: 0.82, y: 0.84, ahead: 0.2, pitch: 0.55, bend: [0.4, 0.45, 0.4, 0.4] },
] as const;
/** Where its knees rest behind its feet's place, metres, and how far they stand apart from the middle. */
export const KNEEL = { back: 0.24, apart: 0.13 };
/** Its hands pressed on the floor: ahead of the knees, aside, up (the wrists, over the claws), the fingers tipped down and turned in. */
export const PRESS = { ahead: 0.86, aside: 0.25, up: 0.085, tip: 0.45, turn: 0.3 };
/** The feet behind the knees, up on their toes: metres back and up, the ankle and the toes' bend, radians. */
export const TRAIL = { back: 0.44, up: 0.135, ankle: -0.35, toes: 0.9 };
/** The shares of the get-up the hands let go of the floor over, and the share the arms hang to before the stance takes them. */
export const PRESSED = [0.46, 0.62] as const;
export const HUNG = 0.78;
/** The shares the left foot, then the right, steps under it, and how high, metres. */
export const STEPS_IN = { left: [0.48, 0.68], right: [0.68, 0.86], lift: 0.1 } as const;
/** Its stagger as it stands: the hips thrown aside and forward, metres, the trunk's roll, radians, from this share on. */
export const STAGGER = { at: 0.74, side: 0.045, on: 0.03, roll: 0.1 };
