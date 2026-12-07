// The flak shotgun's reload in first person as numbers (flak-hand.ts moves the left hand, flak-view.ts
// the gun): shares of the reload, metres in the view (x right, y up, z ahead) and radians unless said.
import type { Vec3 } from '../../mesh';

/**
 * How the left hand carries the two shells in their clip and pushes them home (the user,
 * 2026-12-04, after the reference video), in the shells' own frame [right, up, forward into the
 * chambers]: the hand comes over them from the left, the palm on their heads (`n`, toward the
 * chambers), the fingers to the right across them (`f`) and down round the right one (`curl`), the
 * noses out under the hand; its grip point `at` from the middle of the heads (metres; wield()'s,
 * near the knuckles), the heads `deep` in the hand until then. The fingers open flat (`open`) as they come `push[1]` to `push[0]` metres out
 * of the chambers, the palm driving them home.
 *
 * On their way in they come `tilt` radians off the
 * chambers' line (noses up about their right, rolled about their axis), the wrist turning them in
 * line just before BROUGHT along (1 - u)² (1 - `over` u), which swings some 9 % past the line and
 * back; and pushing them home the wrist bends `flex` radians about their up, about the tab. Off
 * them, the hand goes `away` to the left, down and back (the drop last, past the action's side).
 * The elbow goes toward `pole` in the view, out and ahead: the forearm crosses close to the eye.
 */
export const FLAK_PINCH = {
  push: [0.045, 0.075] as [number, number],
  n: [0.1, 0, 1] as Vec3,
  f: [1, 0, 0] as Vec3,
  at: [0.025, 0.012, -0.004] as Vec3,
  deep: 0.009,
  lift: [0, 0, -0.032] as Vec3,
  curl: 0.52,
  open: 0.2,
  away: [0.17, 0.05, 0.12] as Vec3,
  tilt: [-0.92, -0.1] as [number, number],
  over: 2.6,
  flex: 0.1,
  pole: [-0.8, 0, 0.6] as Vec3,
};

/**
 * The float of a human hand through the flak shotgun's reload (the user, 2026-12-02): how far the
 * left hand drifts in the view (x right, y up, z ahead), metres, and how far it turns about those
 * axes, radians; how far the open gun drifts and rolls, lighter, as a breath. Locked to the shells
 * while they go home, faded in and out at the reload's ends so that its start and end are as before.
 */
export const FLAK_SWAY = {
  hand: [0.005, 0.004, 0.004] as Vec3,
  turn: [0.035, 0.025, 0.045] as Vec3,
  gun: [0.003, 0.0025, 0.002] as Vec3,
  roll: 0.025,
};

/**
 * drift()'s three sines: each its weight, its rate (turns a reload, incommensurate), how far apart
 * the channels' phases are and its own phase.
 */
export const DRIFT = [
  [0.5, 1.7, 1.3, 0],
  [0.3, 2.9, 2.1, 0.7],
  [0.2, 4.6, 0.9, 2.3],
];
/** The float fades in over this share of the reload and out over that one (swayed()). */
export const SWAY_IN = [0.02, 0.16];
export const SWAY_OUT = [0.84, 0.98];
/** The wrist lines the shells up with the chambers over this last share of the way, after turning them off it over this first one. */
export const LINE_UP = 0.08;
export const TURN_OFF = 0.06;
/** The hand locks to the shells this share before BROUGHT, and lets go of them over this share after `home`. */
export const LOCK_IN = 0.1;
export const LOCK_OUT = [0.08, 0.18];
/** The hand comes up off the shells' heads over this share before `home`. */
export const LIFT_OFF = [0.055, 0.02];
/** Where the left hand hangs through a reload when it is at nothing, in the view: under its lower left. */
export const FLAK_HIP: Vec3 = [-0.24, -0.5, 0.16];
/** How late the hand drops down on its way to FLAK_HIP (an exponent of the share gone). */
export const HANG_DROP = 2.5;
/**
 * The way the new shells come to the breech, from the pouch: the share of the reload, then metres to
 * the right, up and ahead of the chambers in the view. In from the left and over the open breech, as
 * in the reference video (the user, 2026-12-04), then down to it.
 */
export const COME = [
  [0.425, -0.27, -0.04, -0.04],
  [0.465, -0.17, -0.01, -0.04],
  [0.51, -0.06, 0.01, -0.03],
];

/**
 * Its keys: the share of the reload; metres to the right, up and ahead; degrees its nose turns to
 * the right and up, and its top leans to the right.
 */
export const KEYS = [
  // The recoil: thrown up and held there, the thumb on the top lever.
  [0, 0, 0, 0, 0, 0, 0],
  [0.09, 0.004, 0.012, -0.004, 1, 5, 1],
  [0.2, 0.006, 0.018, -0.006, 2, 8, 2],
  // Dropped and broken open, the barrels down to the left, the chambers turned up to the eye.
  [0.265, 0.1, -0.045, 0.04, -24, -6, -8],
  [0.3, 0.12, -0.04, -0.015, -27, -3, -3],
  [0.335, 0.118, -0.01, -0.032, -25, 1, 1],
  [0.4, 0.118, -0.016, -0.032, -25, 0, 0],
  [0.55, 0.118, -0.017, -0.032, -25, 0, 0],
  // The shells pushed home push it down and ahead; it dips to swing up.
  [0.625, 0.12, -0.04, -0.01, -24, -5, 1],
  [0.665, 0.14, -0.07, 0.0, -27, -6, 3],
  // Flicked up to the right, its brass in sight, and snapped shut.
  [0.718, 0.18, 0.05, 0.02, -15, 28, 8],
  [0.768, 0.1, -0.022, 0, -20, -3, 6],
  [0.795, 0.09, -0.026, 0.002, -18, -3, 5],
  [0.84, 0.045, -0.014, 0.006, -10, -2, 2],
  [0.9, 0.006, 0.004, -0.002, -2, 1.5, -1],
  [0.95, -0.002, -0.001, 0, 1, -0.4, 0],
  [1, 0, 0, 0, 0, 0, 0],
];
