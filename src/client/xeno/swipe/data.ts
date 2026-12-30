// The xeno's claw swipe (BLOW.CLAW_L, CLAW_R) as numbers: a feral predator's slash, not a
// punch (the user, 2026-12-15: "des mouvements animaux et sauvages"). swipe.ts poses the third
// person with them, view.ts the own view. Times are seconds from the swing's first tick; the
// strike lands at 5 ticks of 14 (PUNCHES' CLAW, 60 Hz): 0.083 s. Visual only.
import { EASE } from '../../clip/clip';
import type { Clip } from '../../clip/clip';
import type { Vec3 } from '../../mesh';
import { BLOW, PUNCHES } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';

const { OUT, IN, SMOOTH, BACK } = EASE;

/** Seconds after its start that a swipe's pose has wholly settled back into the prowl. */
export const SWIPE_END = 0.42;

/**
 * The body through a swipe of the right claws (mirrored for the left), radians, over the prowl's
 * pose: the hips turn first, then the chest whips, then the arm and the head (`lag`). Wind-up
 * (0.045 s): the striking shoulder hiked up and back, the hand raised high over and behind the
 * head, claws spread, the chest coiled away and down, the head low and forward. Strike (0.073 s,
 * the arm's at 0.083): the hand slashes down and across from high outside, the head lunging
 * forward; past the midline by 0.12 s, it recoils and settles (BACK) into the prowl by SWIPE_END.
 * Channels: 0 the pelvis's turn (+ the striking side forward), 1 the spine's bend (- forward),
 * 2 the chest's turn, 3 its bend, 4 its lean away from the striking side, 5 the neck's bend,
 * 6 the head's (+ face up), 7 the clavicle's hike, 8 its swing forward; 9-11 the striking hand,
 * metres from its shoulder in the clavicle's frame (out to its side, up, back: the prowl's chest
 * is pitched some 33° forward under it), 12-14 a lean of its elbow's point (0: where its hinge puts it), 15 how much
 * of the arm is the swipe's; 16 how much the other arm is a forepaw (PAW), 17 how wide the claws
 * spread (1 wide open), 18 the striking wrist's bend (+ the claws down), 19 how much of TWIST
 * its upper arm takes.
 */
export const SWIPE: Clip = {
  at: [0, 0.045, 0.073, 0.12, 0.2, 0.36],
  keys: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, -0.5, -0.15, 0, 0, 0, 0, 0, 0, 0, 0],
    [
      -0.14, -0.1, -0.42, -0.16, 0.16, -0.12, 0.18, 0.36, -0.3, 0.3, 0.32, 0, 2, -1, 0.3, 1, 1, 1,
      -0.5, 1,
    ],
    [
      0.1, -0.16, 0.2, -0.1, 0, -0.2, 0.26, 0.12, 0.12, -0.15, -0.1, -0.6, 0, 0, 0, 1, 1, 1, 0.2,
      0.4,
    ],
    [
      0.22, -0.2, 0.42, -0.18, -0.16, -0.26, 0.3, -0.06, 0.32, -0.3, -0.4, -0.7, 0, 0, 0, 1, 1, 0.5,
      0.55, 0,
    ],
    [
      0.04, -0.08, 0.08, -0.06, -0.03, -0.06, 0.08, 0, 0.06, -0.05, -0.45, -0.35, 0, 0, 0, 0.55,
      0.6, 0.2, 0.15, 0,
    ],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05, -0.5, -0.15, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
  ease: [0, OUT, IN, OUT, SMOOTH, BACK],
  // The hips lead; the spine, the chest and the clavicle a beat behind, then the arm, the head last.
  lag: [
    0, 0.003, 0.006, 0.006, 0.006, 0.016, 0.02, 0.008, 0.008, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0,
    0.004, 0, 0.012, 0.01,
  ],
};

/** The striking upper arm turned out about its own bone at the top of the wind-up, radians (- out, by the rig's y). */
export const TWIST = -1.2;

/** The other arm braced low and forward as a forepaw, armOf()'s: its lift, out, turn in and elbow. */
export const PAW = [1, 0.3, 0, 0.8];

/** The claws' curl spread wide open (SWIPE's channel 17 at 1): near flat, the fingers apart. */
export const SPREAD = 0.05;

/**
 * The own view (view.ts), after a reference's bare-hand fight (the user, 2026-12-22: "les mains se
 * croisent en frappant"; it slashed from the upper corner across into the other hand's lower one):
 * the striking hand (x out on its own side, y up, z ahead of the eye, metres) draws back and up
 * from its guard (VIEW_GUARD) to RAKE_WIND by RAKE_RISE seconds, the anticipation, then is driven
 * ahead and in along a quadratic arc bowed out toward RAKE_BOW to RAKE_END at the strike's tick
 * (RAKE_STRIKE), fast then braking hard (1 - (1 - s)^RAKE_EASE): the arm near straight (0.53 m
 * from the shoulder at most), ahead of the crosshair but short of the midline, on its own side.
 * There it lingers to RAKE_HOLD (the slow motion at the impact), creeping RAKE_CREEP, then rakes
 * through, down and back along an arc bowed toward RAKE_THRU, to its guard by RAKE_BACK. The left
 * hand's points are moved by RAKE_SKEW and its hold ends at its own time, so that the two swipes
 * are not mirrored copies; each swipe moves RAKE_END by up to RAKE_JITTER, by value noise under
 * RAKE_SEED at the swipe's start.
 */
export const RAKE_WIND: Vec3 = [0.27, -0.01, 0.26];
export const RAKE_BOW: Vec3 = [0.22, 0.07, 0.44];
export const RAKE_END: Vec3 = [0.086, -0.02, 0.4];
export const RAKE_CREEP: Vec3 = [-0.005, -0.013, 0.012];
export const RAKE_THRU: Vec3 = [0.16, -0.26, 0.4];
export const RAKE_SKEW: Vec3 = [0.012, -0.018, -0.01];
export const RAKE_JITTER: Vec3 = [0.008, 0.014, 0.008];
export const RAKE_SEED = 4409;
export const RAKE_RISE = 0.03;
/** The strike's tick in seconds (PUNCHES' CLAW: 5 ticks, 0.083 s): the host's, read, not set. */
export const RAKE_STRIKE = PUNCHES[BLOW.CLAW_R].strike / TICK_HZ;
/** When the linger at the impact ends, seconds: right, left (about 0.07 s and 0.075 s of it, and the brake into it). */
export const RAKE_HOLD = [0.15, 0.158];
export const RAKE_EASE = 3;
export const RAKE_BACK = 0.34;
/** When the striking hand starts giving itself back to the guard's set, seconds (its palm, its hook). */
export const RAKE_LET = 0.19;
/**
 * The own hit's hold (Body.halt(), melee/ HOLD) and the linger at the impact are one stop, not two:
 * the own view's play head lags the host's by the hold's lag less this much, seconds, so that the
 * linger plays inside the hit's freeze instead of after it (the longest of RAKE_HOLD's lingers).
 */
export const RAKE_LINGER = 0.075;

/**
 * The own view's hands through the swipe: 0 the striking wrist's bend over its set (radians,
 * + the claws down: back as it winds, near straight at the impact so that the claws lead, flexed as
 * they rake through), 1 how wide its claws spread, 2 how far it hooks them in (half at the strike: a
 * tiger's claw, the claws bent at the target; most raking through), 3 how
 * much the other hand tenses in its guard (VIEW_TENSE), 4 how much the striking hand is set as at
 * the strike (RAKE_TIPS, RAKE_FACE) over its guard's set.
 */
export const RAKE_HANDS: Clip = {
  at: [0, 0.03, 0.083, 0.15, 0.215, 0.34],
  keys: [
    [0, 0, 0, 0, 0],
    [-0.3, 1, 0, 1, 0.75],
    [0.1, 0.7, 0.1, 1, 1],
    [0.16, 0.66, 0.14, 1, 0.85],
    [0.5, 0.25, 0.3, 0.9, 0.15],
    [0, 0, 0, 0, 0],
  ],
  ease: [0, OUT, OUT, SMOOTH, SMOOTH, SMOOTH],
};

/** RAKE_HANDS read this many seconds late on the striking side: right, left (no two swipes alike). */
export const RAKE_HANDS_LAG = [0, 0.006];

/**
 * The striking hand set at the strike, as the right one in the view (x out, y up, z ahead; the
 * left's mirrored): a tiger's claw, the wrist bent back, the open fingers up and a little in and
 * ahead, their claws hooked at the target; the back of the hand (its local x) to the eye, so that
 * the palm faces the way of the strike, ahead, and the fanned fingers read from behind (the claws
 * edge-on, pointing up the view, read as a stick: the first pass, 2026-12-22).
 */
export const RAKE_TIPS: Vec3 = [-0.18, 0.82, 0.55];
export const RAKE_FACE: Vec3 = [0.12, -0.15, -1];

/**
 * The striking hand's palm turned about its forearm through the swipe (radians over the guard's,
 * mirrored): to face the way of the slash, so that the wrist's bend leads with the claws (0.9
 * before 2026-12-15, the palm up and the claws trailing). Eased in over RAKE_RISE and out over the
 * way back (2026-12-22: it snapped on at the first tick, once the guard put the hand in view).
 */
export const RAKE_ROLL = -1.2;

/**
 * The other hand's tension through a swipe, metres over its guard (RAKE_HANDS' channel 3 at 1):
 * drawn back and in a little, braced for the next (the user, 2026-12-22: it stays in its corner).
 */
export const VIEW_TENSE: Vec3 = [-0.015, -0.004, -0.025];

/**
 * The xeno's guard in its own view (guard.ts; the user, 2026-12-22: "on voit les mains de chaque
 * côté de l'écran prêt à frapper", posed after a reference's bare-hand guard: open hands, palms to the
 * floor, claws spread, reaching ahead and in, their tips curled a little down). The wrist (the hand's joint) at the view's bottom edge in the lower corner on its side, the
 * hand rising in toward the centre, clear of the crosshair; as the right one (x out on its side,
 * y up, z ahead of the eye, metres), the left's mirrored and skewed by GUARD_SKEW, so that the two
 * never pose as one.
 */
export const VIEW_GUARD: Vec3 = [0.23, -0.13, 0.33];
export const GUARD_SKEW: Vec3 = [-0.01, -0.008, -0.012];
/**
 * The guard's hand in the view, as the right one (x out, y up, z ahead; the left's mirrored): the
 * way its claws point, ahead and in toward the centre, a little up, and the hand's local x (the
 * rig's, the back of the hand's normal: up and a little to the eye), so that the palm faces the
 * floor, laid flat like a paw over its prey (the user, 2026-12-22: "les paumes sont tournées vers
 * nous, mais il faut plutôt voir les paumes vers le sol"; was palms in to the eye, tips up). Set
 * whatever the arm's line, so that a jump's pose of the chest keeps it.
 */
export const GUARD_TIPS: Vec3 = [-0.48, 0.3, 0.82];
export const GUARD_BACK: Vec3 = [0.12, 0.75, -0.65];
/** The wrists' bend over GUARD_TIPS, radians (- back): right, left; a little apart. */
export const GUARD_COCK = [-0.085, 0];
/** The claws' mean curl in guard, right, left: open and a little curled (SPREAD wide open, the hang's CURL a loose fist). */
export const GUARD_CURL = [0.205, 0.22];
/**
 * How far the guard's claws fan apart, as the hand's finger spread (1 the rest, the ninja's open
 * hand 2.2): open fingers, not one hook (the user, 2026-12-22: "des faucilles noires").
 */
export const GUARD_FAN = 2.5;
/**
 * The guard's breath: two sines at rates that never divide each other (Hz), the second's share, and
 * its rise and pull in, metres (x, y, z); its depth wanders 1 ± GUARD_BREATH_WANDER by noise at
 * GUARD_BREATH_RATE (Hz), so that no two breaths are the same.
 */
export const GUARD_BREATH_HZ = [0.43, 0.71];
export const GUARD_BREATH_MIX = 0.35;
export const GUARD_BREATH: Vec3 = [0.002, 0.009, -0.006];
export const GUARD_BREATH_WANDER = 0.45;
export const GUARD_BREATH_RATE = 0.27;
/** The left hand's breath behind the right's, radians of the first sine: the sides out of phase. */
export const GUARD_BREATH_LAG = 0.9;
/**
 * The guard's smooth drift, metres (x, y, z) at most from it, by value noise at GUARD_DRIFT_RATE
 * per side (Hz), seeded per side (GUARD_SEED + 0 right, + 1 left): a weight shift, a predator's
 * restlessness.
 */
export const GUARD_DRIFT: Vec3 = [0.014, 0.012, 0.016];
export const GUARD_DRIFT_RATE = [0.37, 0.31];
export const GUARD_SEED = 7231;
/**
 * The guard's hands at rest (guard.ts; the user, 2026-12-22: "les doigts ont des petits mouvements
 * saccadés au repos ? on peut faire une animation idle plus sympa ?"): slow sines at rates that
 * never divide each other, no threshold. Digits run index, middle, ring, little, thumb.
 * GUARD_TRAIL: seconds each digit follows the breath, the little finger first, the thumb apart.
 * GUARD_DIGIT: how much of each movement it takes, uneven. GUARD_BREATHE, GUARD_LIFE: the curl of
 * the breath and of each digit's own drift. GUARD_BEND, GUARD_SWAY: the wrist's bend with the breath
 * (GUARD_BEND_LAG seconds behind it) and its own sway, GUARD_TURN its slow roll, radians.
 */
export const GUARD_TRAIL = [0.44, 0.35, 0.24, 0.16, 0.3];
export const GUARD_DIGIT = [0.85, 0.95, 1.12, 1.2, 0.55];
export const GUARD_BREATHE = -0.011;
export const GUARD_LIFE = 0.015;
export const GUARD_BEND = -0.022;
export const GUARD_BEND_LAG = 0.11;
export const GUARD_SWAY = 0.03;
export const GUARD_TURN = 0.035;
/** The two rates of a slow drift, Hz, and what each further channel adds to them. */
export const GUARD_LIFE_HZ = [0.137, 0.223];
export const GUARD_LIFE_STEP = [0.0131, 0.0173];
/**
 * Now and then one hand makes a larger gesture, calm between (gestureAt()): one a GESTURE_CELL
 * seconds of the clock, up to GESTURE_LATE late in it, so 4 to 8 s from one to the next; the hand,
 * the gesture, its size and its pace by hash() under GUARD_SEED. A cell holds one gesture, over
 * before the next cell: never two at once. GESTURE_SIZE and GESTURE_PACE: from, and how much more.
 */
export const GESTURE_CELL = 6;
export const GESTURE_LATE = 2;
export const GESTURE_SIZE = [0.8, 0.3];
export const GESTURE_PACE = [0.94, 0.16];
/** Seconds each digit is behind the gesture: a wave from the little finger to the index, the thumb apart. */
export const GESTURE_WAVE = [0.3, 0.19, 0.08, 0, 0.23];
/**
 * The gestures: 0 the claws spread slowly, then close one after the other; 1 the wrist rolls slowly
 * out and back; 2 the claws close in a wave and open again. Channels: 0 the digits' curl over the
 * guard's, 1 the wrist's bend, 2 its roll (+ the thumb's side up), radians.
 */
export const GESTURES: Clip[] = [
  {
    at: [0, 0.95, 1.3, 2.1, 3],
    keys: [
      [0, 0, 0],
      [-0.13, -0.13, 0.05],
      [-0.135, -0.14, 0.07],
      [0.15, 0.06, -0.05],
      [0, 0, 0],
    ],
    ease: [0, SMOOTH, SMOOTH, SMOOTH, SMOOTH],
  },
  {
    at: [0, 1, 1.9, 2.9],
    keys: [
      [0, 0, 0],
      [-0.05, -0.1, 0.34],
      [0.05, 0.05, -0.15],
      [0, 0, 0],
    ],
    ease: [0, SMOOTH, SMOOTH, SMOOTH],
  },
  {
    at: [0, 0.75, 1.65, 2.6],
    keys: [
      [0, 0, 0],
      [0.17, 0.05, -0.07],
      [-0.09, -0.09, 0.04],
      [0, 0, 0],
    ],
    ease: [0, SMOOTH, SMOOTH, SMOOTH],
  },
];
/**
 * A gesture gives way as the xeno moves (over GESTURE_STILL m/s), leaves the floor or swipes, over
 * GESTURE_YIELD seconds, and may come back over GESTURE_BACK once still.
 */
export const GESTURE_STILL = 0.6;
export const GESTURE_YIELD = 0.2;
export const GESTURE_BACK = 0.8;
/**
 * Running, the guard yields to the bare hands' swing, the marine's (the user, 2026-12-30: "ne pas garder
 * les mains à l'écran quand il court, faire comme pour le marine"; lope.ts): from the first pace
 * (m/s over the floor) to the second. `follow` smooths the pace (1/s), then each hand gives its guard
 * up, and takes it back, at its own rate (1/s: the right's, the left's), so that they never go as one;
 * `wound`: back to the guard for a charge, 1/s.
 */
export const LOPE = { from: 1.5, to: 5, follow: 14, yield: [9, 7.4], back: [6.2, 5], wound: 14 };
/** The swinging claws' curl: half open, hanging (the marine's fists 0.75 to 1); the left's a little more. */
export const LOPE_CURL = [0.42, 0.47];
/** How much of its stride's lag the wrist flaps, radians, and how far behind the arm it is, turns. */
export const LOPE_FLAP = [0.2, 0.13];
/**
 * Moving, the guard bobs with the stride as the hang swung (k: the stride's cosine, + this side's
 * foot ahead), metres at full pace (`g`): up and ahead (y, z) with it, and the hands a little
 * lower and in at speed (GUARD_RUN).
 */
export const GUARD_BOB: Vec3 = [0.008, 0.03, 0.02];
export const GUARD_RUN: Vec3 = [-0.02, -0.02, -0.01];
