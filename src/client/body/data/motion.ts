// The own body's motions as numbers (motion.ts swims and bites, idle.ts breathes): metres in the
// camera's space (right, up, forward) for the right hand, mirrored for the left, radians and seconds.
import type { Vec3 } from '../../mesh';

/**
 * A swimmer's right hand in the view (camera space, mirrored for the left) at six evenly spaced
 * keys of gait.ts's STROKE: reaching ahead, swept wide and down, joined under the chin, then
 * shot out ahead and straight into the next pull.
 */
export const PULL: Vec3[] = [
  [0.1, -0.1, 0.76],
  [0.42, -0.26, 0.5],
  [0.48, -0.33, 0.34],
  [0.1, -0.28, 0.3],
  [0.1, -0.16, 0.52],
  [0.1, -0.11, 0.7],
];
/** How flat the hand lies (0 open, 1 a fist) at the same keys: flat ahead, cupped through the pull, flat again under the chin. */
export const CURLS = [0.05, 0.3, 0.42, 0.05, 0.05, 0.08];
/**
 * How far the hand rolls about the forearm (radians, added to the palm down; over 0 the palm turns
 * outward), at twice PULL's keys (the user, 2026-11-27): the palms joined under the chin, turned
 * down quickly as the hands shoot out (within a twelfth of the stroke), then a little outward at
 * the end of the reach, ready to sweep wide.
 */
export const ROLLS = [0.35, 0.35, 0.25, 0.3, 0.3, -0.3, -0.9, -0.15, 0, 0, 0.1, 0.25];
/**
 * Treading water, each hand sculling in turn: its middle across, down and ahead, and how far it
 * sweeps each way (ahead a quarter of a stroke out of step).
 */
export const TREAD_X = 0.22;
export const TREAD_SWEEP_X = 0.08;
export const TREAD_Y = -0.28;
export const TREAD_SWEEP_Y = 0.06;
export const TREAD_Z = 0.45;
export const TREAD_SWEEP_Z = 0.1;
/** The blends the animation eases, each toward 0 or 1, and how fast (1 / s). */
export const RATES = {
  amp: 8,
  sprint: 6,
  air: 12,
  rise: 10,
  dash: 14,
  plant: 16,
  wall: 10,
  slide: 10,
  stun: 14,
  gun: 10,
  blade: 10,
  feast: 12,
  swim: 8,
};

/**
 * Ticks into a glory kill where the head starts back, where it strikes and where the strike is home:
 * GLORY_TICKS takes his head 0.1 s later (the user, 2026-11-16: the head went too long after).
 */
export const BITE = [46, 104, 114];

/** How far a glory kill's head is drawn back, then how far it strikes (devour()). */
export const BITE_BACK = 0.5;
export const BITE_STRIKE = 1.2;

/** Breaths a second standing still: one every four seconds. */
export const BREATH_HZ = 0.25;
/** The drift's figure eight runs at half the breath across, so the hands trace a lying eight. */
export const DRIFT_HZ = BREATH_HZ / 2;

/** Seconds between two looks at the gun's side standing still, and how long one lasts. */
export const LOOK_EVERY = 7;
export const LOOK_FOR = 1.8;

/**
 * The weapon in the first person breathing and drifting while its holder stands (the user,
 * 2026-11-28): it rises and falls 4 mm with each breath, its nose 0.6° with it, wanders 3 mm across
 * in a slow figure eight and rolls 0.8°; the drift's and the roll's phases.
 */
export const IDLE_ACROSS = 0.003;
export const IDLE_UP = 0.004;
export const IDLE_ROLL = 0.014;
export const IDLE_NOSE = 0.01;
export const DRIFT_PHASE = 0.6;
export const ROLL_PHASE = 2.1;
/** A look at the gun's side turns in and back in this many seconds. */
export const LOOK_TURN = 0.5;
/** The view's width to its height until the first frame tells it. */
export const WIDE = 1.6;
/** A kick this much over the last is a fresh shot (the harpoon's bolt leaves the tube). */
export const FRESH_KICK = 0.5;
/** Rising in the air: faster up than this, metres a second. */
export const RISING = 0.5;
/** The flak shotgun's hold past which its fists and its wield count as holding it. */
export const HELD = 0.02;
