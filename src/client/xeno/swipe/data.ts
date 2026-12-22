// The xeno's claw swipe (BLOW.CLAW_L, CLAW_R) as numbers: a feral predator's slash, not a
// punch (the user, 2026-12-15: "des mouvements animaux et sauvages"). swipe.ts poses the third
// person with them, view.ts the own view. Times are seconds from the swing's first tick; the
// strike lands at 5 ticks of 14 (PUNCHES' CLAW, 60 Hz): 0.083 s. Visual only.
import { EASE } from '../../clip/clip';
import type { Clip } from '../../clip/clip';
import type { Vec3 } from '../../mesh';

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
 * The own view (view.ts): the striking hand (x out on its own side, y up, z ahead of the eye,
 * metres) rises from its guard (VIEW_GUARD) into the view's upper corner on its side by RAKE_RISE
 * seconds, then slashes along a curve, a quadratic arc from RAKE_WIND bowed ahead, up and out toward
 * RAKE_BOW (within the arm's reach from the shoulder, under and beside the eye), down across to
 * RAKE_END in the other lower corner by RAKE_SLASH seconds, fast then slowing
 * (1 - (1 - s)^RAKE_EASE): it crosses the view's centre at the strike's tick (5 ticks) and stays in
 * view the whole 0.16 s of the slash (the user, 2026-12-15: it crossed in two frames); then it
 * swings back low to its guard by RAKE_BACK.
 */
export const RAKE_WIND: Vec3 = [0.3, 0.2, 0.36];
export const RAKE_BOW: Vec3 = [0.2, 0.22, 0.55];
export const RAKE_END: Vec3 = [-0.22, -0.2, 0.34];
export const RAKE_RISE = 0.03;
export const RAKE_SLASH = 0.19;
export const RAKE_EASE = 3;
export const RAKE_BACK = 0.34;
/**
 * How far under the straight way back to the guard the hand sags on it, metres, negative over it:
 * a low arc up through the view's lower third (0.3 before 2026-12-22, out of the view to the hang
 * under it; 0.04 then, with RAKE_RECOIL 0.05, it still slid half out of the bottom edge).
 */
export const RAKE_DIP = -0.03;
/** How far the way back bows toward the eye, metres: the arm recoils a little before it resets. */
export const RAKE_RECOIL = 0.02;

/**
 * The own view's hands through the swipe: 0 the striking wrist's bend over the guard's (radians,
 * + the claws down through the slash: back as it rises, flexed through the strike), 1 how wide its
 * claws spread, 2 how far it hooks them in past the strike, 3 how much the other hand tenses in its
 * guard (VIEW_TENSE).
 */
export const RAKE_HANDS: Clip = {
  at: [0, 0.03, 0.083, 0.19, 0.34],
  keys: [
    [0, 0, 0, 0],
    [-0.4, 1, 0, 1],
    [1.05, 1, 0, 1],
    [1.1, 0, 1, 1],
    [0, 0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, OUT, SMOOTH],
};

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
export const GUARD_COCK = [-0.08, 0.02];
/** The claws' curl in guard: open and a little curled (SPREAD wide open, the hang's CURL a loose fist). */
export const GUARD_CURL = 0.2;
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
 * The claws flexing in guard: by noise at GUARD_FLEX_RATE (Hz, per side), over GUARD_FLEX_FROM they
 * curl in up to GUARD_FLEX more and the wrist cocks back GUARD_FLEX_COCK more (radians), in bursts
 * of irregular length and depth; GUARD_TWITCH is the curl's small ever-present quiver, GUARD_SWAY
 * the wrist's (radians).
 */
export const GUARD_FLEX_RATE = [0.9, 0.77];
export const GUARD_FLEX_FROM = 0.52;
export const GUARD_FLEX = 0.15;
export const GUARD_FLEX_COCK = -0.16;
export const GUARD_TWITCH = 0.05;
export const GUARD_SWAY = 0.06;
/**
 * Moving, the guard bobs with the stride as the hang swung (k: the stride's cosine, + this side's
 * foot ahead), metres at full pace (`g`): up and ahead (y, z) with it, and the hands a little
 * lower and in at speed (GUARD_RUN).
 */
export const GUARD_BOB: Vec3 = [0.008, 0.03, 0.02];
export const GUARD_RUN: Vec3 = [-0.02, -0.02, -0.01];
