// How a runner carries his weapons as numbers (carry.ts poses it): metres and radians in the body's frame unless said.
import type { Vec3 } from '../../mesh';

/**
 * A long gun's butt plate in the hollow of the right shoulder: from the shoulder joint, in the
 * chest's frame (to its right, up, back). The gun goes from there along the look, so it is
 * shouldered whatever the pitch (the user, 2026-11-10: it hung across the belly).
 */
export const POCKET: Vec3 = [-0.025, -0.01, -0.13];
/**
 * The rifle's, as POCKET: on the front of the shoulder beside the collarbone, higher and nearer the
 * neck, where a rifleman presses it (the user, 2026-12-14). In POCKET its butt went 2.5 cm into the
 * upper arm. And where the right elbow goes from the line of the shoulder to the wrist (the body's
 * right, up, ahead): out to the side, the forearm clear of the stock. stock.test.ts holds both.
 */
export const RIFLE_POCKET: Vec3 = [-0.092, 0.043, -0.13];
export const RIFLE_ELBOW: Vec3 = [2.1, -1, 0];
/**
 * Where the flak shotgun's stock pad sits at the hip, from the pelvis: to the right, up, ahead
 * (metres, the body's frame on its heading), so that the right forearm lies over the stock.
 */
export const HIP: Vec3 = [0.2, 0.14, 0.16];
/**
 * How far it swings at a run's stride (metres to the right, up and ahead), and how far its barrels
 * sway across (radians); a walk swings it in proportion, and it dips a little at speed.
 */
export const HIP_SWAY = [0.025, 0.025, 0.06, 0.09];
/**
 * A shot's recoil at the hip (the user, 2026-12-01: much more): the seconds it lasts, how far it
 * throws the gun back and up (metres) and its muzzle up (the tangent, about 25 degrees).
 */
export const HIP_KICK = [0.28, 0.12, 0.05, 0.47];
/**
 * The flak shotgun broken open to reload, as in the own view (body/aim.ts FLAK_OPENED): its pad
 * brought in toward the belly and up (metres to the right, up, ahead), its muzzles up a little and to the
 * right (tangents; the barrels drop off it), so that the left hand lies flat on its breech; and its flick shut at the end,
 * the muzzles thrown up (the tangent at the peak).
 */
export const HIP_OPEN = { at: [-0.08, 0.14, 0.02], down: -0.05, right: 0.4, flick: 0.5 };
/**
 * Where the rocket launcher's grip is at the hip, from the pelvis, as HIP: the forearm level under
 * its body, the elbow behind it.
 */
export const ROCKET_HIP: Vec3 = [0.22, 0.18, 0.29];
/** The flak shotgun's stock pad in its own space (flak/fixed.ts BOTTOM and TOP's last points). */
export const FLAK_PAD: Vec3 = [0, -0.048, 0.067];
/** How much further ahead the butt is when the gun points straight up or down the chest: its plate, on end, clear of it. */
export const TIPPED = 0.05;
/**
 * How far the chest turns to the right behind a shouldered gun, the left shoulder toward its front
 * grip, at least and at most: a rifleman's bladed stance, radians.
 */
export const BLADED = [0.5, 1.25];
/** The share of the barrel's pitch the trunk leans with. */
export const LEAN = 0.6;
/**
 * How far the left wrist is from its shoulder at most, which the trunk turns for: the elbow bent
 * under 120 degrees under the gun, the shoulder left where it is (the user, 2026-11-10: the arm
 * stretched and pulled the shoulder out to reach the grip).
 */
export const BENT = 0.47;
/** The same at the hip, the flak shotgun's: the left arm out further, under a squarer trunk. */
export const HIP_REACH = 0.6;
/**
 * The same for the rocket launcher at the hip: the left arm out nearly straight to its upright
 * grip, so the trunk turns about 30 degrees, not the 70 to 85 a bent arm asked (a man's 50).
 */
export const ROCKET_REACH = 0.54;
/**
 * How the left hand lies on a handguard, as wield()'s tilt, by the gun's kind (kindOf()): the
 * thumb this far off the handguard's line (radians; the rifle's 45 degrees, the flak shotgun's
 * fore-end 34), so the fingers lead along the forearm and the handguard runs across the palm on a
 * slant, as a real support hand holds it (the report had the wrist 45 degrees toward the little
 * finger).
 */
export const FORE_TILT: Record<number, number> = { 3: 0.785, 4: 0.6 };
/**
 * Where the left elbow goes under a handguard (the rifle's, the flak shotgun's), as the pole's
 * share of the body's left, down and back: down and back more than out, so the palm-up hand needs
 * no more than a man's turn of the forearm (out to the side it read 40 degrees past it).
 */
export const FORE_POLE = [0.2, 1, 0.5];
/**
 * Where the flak shotgun's fore-end is held from the left wrist (as RIFLE_HOLD: metres along the
 * fingers and toward the palm). Its hold point is already under the walnut (FORE_CUP), so the palm
 * lies on it: with the rifle's fist the hand hung 3 cm under it and the fingers did not reach its side.
 */
export const FLAK_HOLD = [0.065, 0.005];
/** How far the pole takes the left elbow down under a long gun, off the fingers' line (wield()'s `down`). */
export const FORE_DOWN = 2;
/** The left hand on the rocket launcher's upright grip, from over it: the thumb 22 degrees past the grip's line, so the fingers point a little down with the forearm. */
export const ROCKET_TILT = [-Math.sin(0.384), Math.cos(0.384)];
/** The low ready of a sprint: the barrel this far under the horizon and to the left of the look, the butt still in the shoulder. */
export const LOW = [0.6, 0.35];

/**
 * The rifle reloaded (the user, 2026-12-12, as the own view's RIFLE_KEYS): cradled before the right
 * shoulder, clear of the head and the chest. Its butt goes this far from the shoulder's joint (to
 * the right, up, ahead), its nose up along `nose` (the same frame), its top leaning right by `roll`;
 * the trunk turns back square by `square` of its bladed stance.
 * The stock lies outside the right arm, the elbow down along `elbow` (the same frame, from the line
 * of the shoulder to the wrist): held upright, it went 3 cm into the forearm for the whole reload and
 * its butt into the crook of the elbow (reported by the user, 2026-12-13). `roll`, `at` and `elbow`
 * go together: stock.test.ts holds the clearance.
 * `sky` and `low` are added to the beats (CRADLE_KEYS' channels), by how far the butt is raised, times
 * the look's rise and the chest's lean ahead (crouched, the head and the shoulder leave less room).
 */
export const CRADLE = {
  at: [0.148, -0.131, -0.011] as Vec3,
  nose: [-0.02, 0.57, 0.82] as Vec3,
  roll: 0.94,
  square: 1.1,
  elbow: [-0.29, -0.96, 0.04] as Vec3,
  sky: [2.77, 0, 0, 0.19, 1.18, -0.95, 0],
  low: [0.17, 0, 0, 0.85, 0.23, 0.09, -1.69],
};
/**
 * Its beats: the share of the reload; how far up its nose is; its nose thrown up (tangent); the chest
 * turned to the right (radians); the butt raised (metres); how far the butt is out of the shoulder
 * and the top leant over; the butt pushed ahead (metres); the elbow tucked. The butt comes up off the
 * shoulder and over the arm to the outside, the elbow down under it first, and back the same way, so
 * that the stock never crosses the arm (the user, 2026-12-14).
 */
export const CRADLE_KEYS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0.035, 0.1, 0.01, 0.02, 0.09, 0.15, 0.042, 0.53],
  [0.07, 0.22, 0.01, 0.02, 0.129, 0.54, 0.074, 0.84],
  [0.105, 0.55, 0.01, 0.02, 0.085, 0.9, 0.07, 1.06],
  [0.145, 1.03, 0, 0.05, 0, 1.03, 0, 1.03],
  [0.2, 1, -0.06, -0.06, -0.015, 1, 0, 1],
  [0.3, 1, 0.02, -0.2, -0.01, 1, 0, 1],
  [0.38, 1, 0.03, -0.22, 0, 1, 0, 1],
  [0.53, 1, 0, -0.04, 0, 1, 0, 1],
  [0.6, 1, 0.02, 0, 0.005, 1, 0, 1],
  [0.66, 0.99, -0.05, -0.06, -0.015, 0.99, 0, 0.99],
  [0.6875, 0.99, -0.04, 0.02, -0.01, 0.99, 0, 0.99],
  [0.72, 1, 0.12, 0.1, 0.02, 1, 0, 1],
  [0.78, 0.59, 0.02, 0.05, -0, 1.29, 0.065, 1.15],
  [0.83, 0.59, 0, 0.03, 0.068, 1.27, 0.1, 1.03],
  [0.875, 0.28, 0, 0.01, 0.105, 0.84, 0.094, 0.89],
  [0.915, 0.06, 0, 0, 0.122, 0.38, 0.076, 0.69],
  [0.955, 0.2, 0, 0, 0.055, 0.085, 0.03, 0.2],
  [1, 0, 0, 0, 0, 0, 0, 0],
];

/** How far down a long gun goes to rest it a moment standing still (CHECK), of the low ready. */
export const RESTED = 0.75;

/**
 * The katana in a swordsman's middle guard (the user, 2026-11-10: stand like a samurai): both
 * hands on the grip a fist before the navel, on the body's middle, the blade rising ahead toward a
 * foe's throat. The guard's numbers (see katana.ts) from the eye.
 */
export const CARRY = [-0.02, -0.5, 0.26, 0, 0.45, 0.89];
/** How far left of the right hand the Hunter's left one is in his guard (brandish()), metres. */
export const OFF_HAND = 0.26;
/**
 * The Hunter's guard, as CARRY: the claw higher and further ahead than a katana's grip, a
 * predator's (the user, 2026-11-24: more aggressive), its blades rising toward a foe.
 */
export const HUNT = [0, -0.36, 0.42, 0, 0.6, 0.8];
/** How far the Hunter's trunk bends forward over his guard, radians (none through a cut). */
export const HUNCH = 0.2;
/**
 * The Hunter's guard alive (the user, 2026-11-30: too stiff): each fist drifts on slow waves of
 * its own, to the side, up and ahead (hertz, metres), and the left one waits LEFT lower and nearer
 * than the right, not its mirror.
 */
export const GUARD_DRIFT = [
  [0.13, 0.035],
  [0.3, 0.03],
  [0.1, 0.05],
];
export const LEFT = [0.04, 0.06];
/**
 * Running, his guard gives way to a man's arm swing (swing() in hunter/motion.ts: the user,
 * 2026-11-30, the left arm hung straight from fists placed for the runner's shorter arms), and the
 * chest turns PUMP_TWIST after the fist that goes ahead (radians).
 */
export const PUMP_TWIST = 0.1;
/**
 * Walking, his guard goes with his steps (the user, 2026-11-30: a slight movement at a slow
 * walk): each fist STEP[0] ahead and STEP[1] up as its leg goes back, and as far the other way
 * (metres), and STEP[2] of the run's turn of the chest.
 */
export const STEP = [0.07, 0.03, 0.6];
