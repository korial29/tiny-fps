// The zombie's rise from the body, as the client draws it (rise.ts, phases.ts; the user, 2026-12-12,
// round 5).
import { JOINT as J } from '../../rig';

/**
 * Without the victim's body as last drawn (a player who came in after the kill): the standing pose
 * laid on its back, the pelvis LAID_HIPS metres over the floor, LAID_TILT radians back.
 */
export const LAID_HIPS = 0.14;
export const LAID_TILT = Math.PI / 2;
/** Seconds a man taken on his feet falls in, before he lies there and rises (2026-12-29: he snapped to the floor). */
export const FELL = 0.4;

/** Seconds into the rise a finger twitches at and takes, and how far it curls. */
export const TWITCH = { at: 0.42, over: 0.32, curl: 0.4 };
/** The fingers flat on the floor as he pushes up. */
export const PRESS_CURL = 0.15;
/**
 * The fits (phases.ts): the spasms of the back, [tick, ticks, share], each bending the loins and
 * the chest back by ARCH radians; the head lolling, LOLL radians aside and nodding. On its back, the
 * pelvis tips by the third of ARCH of it: the hips and the shoulders stay down, the loins arch.
 */
export const SPASMS = [
  [3, 20, 0.7],
  [20, 18, 0.9],
  [36, 22, 1.1],
] as const;
export const ARCH = [0.25, 0.42, 0.55];
export const LOLL = [0.45, 0.25];
/**
 * The limbs on the floor through the fits (the coordinator, 2026-12-13), dropped onto it over FLOP
 * ticks, but for one at a time thrown off it: [its root, the fits' tick, the ticks it takes, metres
 * up, aside]. Two feet lying on one another part by APART metres.
 */
export const FLOP = 8;
export const JERKS: readonly (readonly [number, number, number, number, number])[] = [
  [J.ARM_R, 3, 11, 0.26, 0.1],
  [J.THIGH_L, 14, 12, 0.22, 0.08],
  [J.ARM_L, 26, 10, 0.3, 0.12],
  [J.THIGH_R, 36, 12, 0.24, 0.08],
  [J.ARM_R, 48, 10, 0.2, 0.08],
];
export const APART = 0.16;
/** How far before its chest an upper arm falls, metres. */
export const ACROSS = 0.3;
/** How high over the floor the joints are whose skin or armour rests on it, metres: the knee, the ankle, the toes, the wrist. */
export const REST_AT = { knee: 0.085, ankle: 0.065, toe: 0.025, wrist: 0.075 };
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
export const TRAIL = { back: 0.44, up: 0.15, ankle: -0.2, toes: 0.9 };
/** The shares of the get-up the hands let go of the floor over, and the share the arms hang to before the stance takes them. */
export const PRESSED = [0.46, 0.62] as const;
export const HUNG = 0.78;
/** The shares the left foot, then the right, steps under it, and how high, metres. */
export const STEPS_IN = { left: [0.48, 0.68], right: [0.68, 0.86], lift: 0.1 } as const;
/** Its stagger as it stands: the hips thrown aside and forward, metres, the trunk's roll, radians, from this share on. */
export const STAGGER = { at: 0.74, side: 0.045, on: 0.03, roll: 0.1 };

/** The arms as it rolls over, drawn in before its chest: the shoulder's and the elbow's bend, radians. */
export const TUCK = [0.5, 1.9];
