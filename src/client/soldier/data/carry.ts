// How a runner carries his weapons as numbers (carry.ts poses it): metres and radians in the body's frame unless said.
import type { Vec3 } from '../../mesh';
import { AXIS_AHEAD, BACK } from '../../gun/rocket/constants';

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
/**
 * The left hand on the rocket launcher's upright grip, from over it: the thumb 13 degrees past
 * the grip's line (it was 11 inside it with the grip 18 cm ahead of the right hand, 22 past it at
 * the hip), so that with the grip 26 cm out the wrist stays within its bend toward the little
 * finger (the user, 2026-12-22).
 */
export const ROCKET_TILT = [-Math.sin(0.22), Math.cos(0.22)];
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
 * hunter's (the user, 2026-11-24: more aggressive), its blades rising toward a foe.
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

/**
 * The rocket launcher on the right shoulder (the user, 2026-12-22: it was held at the hip like a
 * rifle; a rocket launcher is carried and fired on the shoulder), shoulder.ts poses it.
 * `at`: where its underside rests, from the right shoulder's joint in the chest's frame (to the
 * right, up, back): on the top of the deltoid, outside the joint so its flank clears the head and
 * the space helmet (2.4 cm at the least). `rest`: that point in the gun's own space (up from the
 * grip, back behind it: its back end, 28 cm behind the grip). `lean`: the trunk's lean forward into it (radians).
 * `turn`: the trunk's turn to the right (radians, as BLADED), fixed so that it does not swing with
 * each breath; `reach`: the left wrist's distance from its shoulder past which it turns further
 * (as BENT). `elbow`: the right elbow's way from the line of the shoulder to the wrist (the body's
 * right, up, ahead): down and back, under the tube, not winged. `fore`: the left elbow's pole (as
 * FORE_POLE: out, down, back), a little out so the forearm clears the chest. `blade`: the left
 * shoulder blade's turn forward round the chest (radians about its upright), so the left arm
 * reaches the front grip 26 cm ahead with its elbow bent (55-80 degrees), not nearly straight,
 * where each step's sway swung it open and shut (the user, 2026-12-22: the joints). `down`: how much
 * further out it rests a radian of the look down, the head coming forward over its back end.
 * `slid`: how far he lifts it off the shoulder in a slide (metres ahead and up, at its full weight),
 * the trunk laid back under it: on the shoulder the left forearm sank 12 cm into the chest.
 * `low`: the sprint's low ready, as LOW (radians down, to the left). `cant`: its roll on the
 * shoulder (radians), the top toward the head, the right hand under it.
 */
export const ROCKET_SHOULDER = {
  at: [0.185, 0.06, 0.02] as Vec3,
  rest: [0, 0.045, -AXIS_AHEAD - BACK] as Vec3,
  lean: 0.1,
  turn: 0.42,
  elbow: [0, -0.4, -1] as Vec3,
  fore: [0.85, 1, 0.05],
  down: 0.06,
  reach: 0.54,
  blade: -0.45,
  slid: [0.35, 0.12],
  low: [0.12, 0.08],
  cant: 0.32,
};
/**
 * Its life on the shoulder, never still and never twice the same (the user, 2026-12-22): the drift
 * of a man holding a weight up (`hz`: the rates of three channels of value noise, cells a second,
 * that do not divide each other; `drift`: the metres each moves the rest point to the right, up and
 * ahead, `shift` times more at a run's speed); the aim's own wander (tangents to the right and up,
 * and its roll in radians); a run's carry (`bounce` at each footfall and `sway` with the stride,
 * metres, the share `aimed` kept while aiming, lagging the foot by `lag` of a stride; `stride`: how
 * far a stride's phase strays, in strides, and its size, a share, from one footfall to the next);
 * `follow`: the share of the chest's yaw off the hold's turn (the gait's swing, the body's drift)
 * the nose follows when he does not aim, and `steady` of it aiming at a run's speed. The wander's roll is 0: rolling the tube turned the right
 * upper arm and hand as one (motion-report lockstep).
 */
export const ROCKET_LIFE = {
  hz: [1.6, 2.3, 1.9],
  drift: [0.004, 0.005, 0.003] as Vec3,
  wander: [0.015, 0.012, 0],
  stride: [0.04, 0.6],
  bounce: 0.007,
  sway: 0.016,
  lag: 0.07,
  aimed: 0.35,
  follow: 1,
  steady: 0.2,
  shift: 3,
};
/**
 * A volley's kick on the shoulder: the seconds it lasts, the metres it throws the launcher back
 * and its nose up (tangent), and how much each volley differs from the last (a share, seeded by
 * the shot count): a heavy tube rocks the shoulder back, it does not jump.
 */
export const ROCKET_KICK = { time: 0.4, back: 0.02, up: 0.1, side: 0.04, spread: 0.3 };
/**
 * The head laid into the tube's sight: the neck's roll toward the right shoulder and its turn
 * (radians, aiming and at rest), the head's share of it, and how far behind the neck it follows
 * (seconds of the drift): a cheek weld, not a tilt held stiff. `carried`: the share of the trunk's
 * drift (alive() twist and bend) the head goes with: held still in the world against it, the neck
 * only undid the trunk's sway, a single wave (motion-report periodic). `ride`: the most of the
 * chest's sway the head rides on the move, varying; `look`: his glances about off the tube's line
 * on the move (radians); `jar`: each footfall's sharp jolt round (radians), not a sine.
 */
export const ROCKET_HEAD = {
  roll: [0.08, 0.05],
  turn: 0.2,
  head: 0.65,
  lag: 0.18,
  sway: 0.12,
  carried: 0.7,
  ride: 0.6,
  look: 0.15,
  jar: 0.08,
};
/**
 * The rest of the body alive under the launcher (shoulder.ts alive(), radians unless said): the
 * right shoulder's shrug, `still` of it gone at a run's speed (the stride carries it then); the
 * chest's twist; how far the right elbow drifts off its pole (`elbow`) and the left (`left`); the
 * head's nod; the waist's bend forward and to the side; the trunk's turn (`yaw`, a weight shift);
 * `run`: how many times more the trunk and the left elbow drift at his speed (aiming too); `slide`:
 * the metres the left hand shifts on the front grip at a run (3.5 cm: at 4 the grip's gap opened
 * in a sprint). Measured with motion-report: without them the
 * right clavicle froze on a run, the elbow moved as one with the hand, and the trunk and the neck
 * swung as single sines.
 */
export const ROCKET_BODY = {
  shrug: 0.06,
  still: 0.5,
  twist: 0.07,
  elbow: 0.08,
  nod: 0.12,
  bend: 0.045,
  yaw: 0.04,
  run: 4,
  left: 0.1,
  slide: 0.035,
};
