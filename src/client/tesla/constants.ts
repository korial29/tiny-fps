// The drawn side of the Tesla gun (the rail gun): what it does to those it shocks, and its ring.
// The host's side is shared/tesla/.

/** How strong the shock of a victim of the bolt is drawn, from the first touch to the full hold; of one the ring drains; and the seconds it dies down over. */
export const HOLD = [0.6, 1] as const;
export const DRAINED = 0.75;
export const FADE = 0.25;

/** The lightning over a body: [halo, core] half widths in metres and colours. */
export const SKIN: [number, number[]][] = [
  [0.011, [0.5, 0.25, 1.8]],
  [0.0045, [1.9, 1.6, 3.2]],
];
export const SKIN_FAR: [number, number[]][] = [[0.009, [0.28, 0.06, 2.6]]];
/** Metres past which it thickens with the distance. */
export const SEEN = 9;
/** The Hunter's radii, in a man's. */
export const GIRTH = 1.7;
/** Victims drawn in full in a frame; the others as from afar. */
export const FULL = 3;
/** Per level of detail (0 far, 1 near, 3 close): kinks to a bone, strands round the trunk besides the limbs', arcs to the ground. */
export const DETAIL: Record<number, [number, number, number]> = {
  0: [1, 1, 1],
  1: [2, 2, 2],
  3: [3, 3, 2],
};

/** Victims that light what is round them, the nearest first; the light's range, strength and colour. */
export const GLOWS = 2;
export const [GLOW_RANGE, GLOW] = [2.4, 1];
export const GLOW_RGB = [0.6, 0.35, 2];

/** The convulsion: how far each joint jerks at the full shock, radians, and its beats a second. */
export const JERK = { spine: 0.07, chest: 0.1, head: 0.2, arm: 0.16, knee: 0.14, rate: 9 };

/**
 * The ring in the shooter's own view, where a loop on the floor is mostly under the screen: the
 * heights of its loops, the bolts that stand on it and how tall, and those that run out to it.
 */
export const LOOPS = [0.15, 0.95];
export const [TONGUES, TONGUE] = [14, 1.5];
export const SPOKES = 8;

/**
 * The bolt's power (the user, 2026-12-12: the Tesla gun must feel powerful while its bolt is out).
 * Braided: STRANDS lightnings twist round its axis, BRAID metres out from it at the widest, turning
 * TWIST times a metre and spinning SPIN radians a second; the others' strands besides the first
 * have half its kinks. The own bolt has OWN_STRANDS, so that it does not fill the view.
 */
export const [STRANDS, OWN_STRANDS] = [3, 2];
export const BRAID = 0.11;
/** The own bolt's, near the eye: wider, its strands blurred into a haze that hid the gun's front. */
export const OWN_BRAID = 0.03;
export const [TWIST, SPIN] = [0.35, 9];
/** Branches off the bolt: how many, their segments, and how far each segment goes (metres). */
export const [BRANCHES, BRANCH_STEPS, BRANCH_STEP] = [3, 4, 0.22];
/**
 * A branch that strikes what is near: the chance a frame that one is looked for (one world ray),
 * how far (metres) and how far down it leans (0 across, 1 straight down); its segments.
 */
export const [STRIKE_CHANCE, STRIKE_REACH, STRIKE_DOWN, STRIKE_STEPS] = [0.5, 2.6, 0.55, 5];
/** Metres from the shooter's eye within which his own bolt draws no strike: it swept across his view. */
export const STRIKE_NEAR = 5;
/** The bolt's first frames: seconds of the flash, and how much thicker and brighter it is then. */
export const [FIRST, FIRST_WIDE] = [0.06, 2.4];
/** The violet splash where it ends: its radius (metres), on a body and on a wall. */
export const [SPLASH_BODY, SPLASH_WALL] = [0.07, 0.08];
export const SPLASH_RGB: [number, number, number][] = [
  [0.5, 0.22, 1.6],
  [1.6, 1.3, 3],
];
/**
 * The crackling halo round the one it holds: lightning spikes out of where it ends on him, how
 * many, and how long (metres) at the first touch and at the full hold. Glows draw opaque: a halo
 * as a disc hid him.
 */
export const SPIKES = 6;
export const HALO = [0.22, 0.4];
/** The muzzle's flickering light: range (metres), strength and colour; the end's on a wall. */
export const [MUZZLE_RANGE, MUZZLE_LIGHT] = [4.5, 1.6];
export const MUZZLE_RGB: [number, number, number] = [0.6, 0.4, 1.9];
export const [END_RANGE, END_LIGHT] = [3.5, 1.8];

/**
 * The own view at each pulse of the bolt (play/effects.ts, the user 2026-12-12: no pitch, the
 * crosshair stays on the aim): the eye's dip (metres a second), the roll's jolt (radians a second),
 * the field of view's surge (degrees) and how much more of all three at the full hold; the
 * surge's fade a second.
 */
export const ZAP_VIEW = [0.04, 0.16, 0.9, 0.8];
export const ZAP_SURGE = 14;

/**
 * The held gun fighting its shooter while the bolt is out (the user, 2026-12-12: hard to hold,
 * still precise): a slow wander, the gun pulling the arms about at 1.3 to 2.9 Hz, and a fast buzz
 * at 23 to 29 Hz; metres of each at the first touch, cold, and the nose's wander (tangent). Both grow
 * by `grip` times at the full hold and by `heat` times hot. The aim never moves: only the gun.
 */
export const TREMOR = { wander: 0.0035, buzz: 0.0009, nose: 0.008, grip: 1.6, heat: 0.8 };
/**
 * The same on another runner's arms (soldier/carry.ts): the nose's kick up at each pulse (tangent;
 * a kick of the shoulder back twisted his trunk past its limit, pose-report), the trunk's brace
 * forward (radians).
 */
export const BRACE = { kick: 0.035, lean: 0.06 };
