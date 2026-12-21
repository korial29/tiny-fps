// The pistol held in both hands as others see a runner fire it (soldier/brace.ts), as numbers.
// The user, 2026-12-21: "l'animation de tenue du pistolet n'est pas réaliste et pas humaine en 3rd
// person avec un marine": the gun was held in one hand before his face, the elbow folded under it
// (65 degrees), the wrist bent 112 degrees, like a phone. Now an isosceles hold: the arms out, the
// left hand round the right on the grip, the head behind the sights.

/**
 * Where the grip is from the camera's eye (right, up, ahead of the look, metres) as the hold below
 * puts it on average, standing and at a run (measured over pose-report's shoot and runshoot,
 * 2026-12-21): where the shots others see leave from (combat/state.ts gun(), aimed()). Shared out
 * by the running speed, BRACE_RUN m/s giving all of the run's.
 */
export const BRACE_AIM: [number, number, number] = [0.06, -0.21, 0.73];
export const BRACE_PULLED: [number, number, number] = [0.06, -0.34, 0.54];
export const BRACE_RUN = 6;

/** The middle of his eyes in the head's frame (face/features.ts EYE, 0.07 m over the head joint). */
export const EYES: [number, number, number] = [0, 0.07, -0.085];
/**
 * The grip from his own eyes (EYES), metres right and up of them, standing and at a run: the
 * sights at his eyes, before his right one; at a run before his chest, the forearms level.
 */
export const BRACE_SIGHT = [
  [0.03, -0.09],
  [0.06, -0.33],
];
/**
 * How far the grip is from the right shoulder, metres, standing and at a run: the gun is out along
 * the look until the arm reaches it, so that it goes with the body as it leans and the elbow keeps
 * its bend, near straight standing (150 to 164 degrees) and at about 90 at a run. Past 0.62 the
 * arm locks; under 0.6 the forearm rises to the grip and bends the wrist past its 35 degrees.
 */
export const BRACE_REACH = [0.61, 0.47];
/** The least the grip is ahead of his eyes, metres, where the arm's reach finds no place. */
export const BRACE_NEAR = 0.3;

/**
 * His hold is never still (the user, 2026-12-19: imperfections): the grip wanders about it,
 * metres, on smooth seeded noise of its own pace per axis (Hz), the run's shake wider.
 */
export const BRACE_DRIFT = { at: [0.007, 0.005, 0.006], hz: [0.53, 0.71, 0.37], run: 1.8 };

/**
 * A shot's kick: the grip thrown up and back (metres) and the muzzle up (radians), each shot its own
 * share of it (0.75 to 1.25), gone in `secs`, the hands settling back with an ease.
 */
export const BRACE_KICK = { up: 0.014, back: 0.012, flip: 0.16, secs: 0.2 };

/**
 * The left hand round the right on the grip, from the right's grip point in the gun's axes
 * (right, up, ahead), metres: on its left side, a little lower and ahead, the fingers over the
 * right's. The handle it closes round leans `rake` radians from the gun's up: forward, so that its
 * thumb lies along the frame and its wrist stays within range (back, 0.3, bends it 47 degrees).
 */
export const SUPPORT = { at: [-0.034, -0.016, 0.012] as [number, number, number], rake: -0.45 };
/** The left elbow's way, in the look's frame (right, up, ahead): down and out, lower than the right. */
export const SUPPORT_POLE: [number, number, number] = [-0.6, -1, -0.1];
/**
 * The right elbow's way (right, up, ahead), and how much of the way to it: out more than down. Down
 * (the old pole) lifts the forearm to the grip and bends the wrist toward the little finger past its
 * range; further out it turns the forearm past its pronation.
 */
export const BRACE_POLE: [number, number, number] = [1, -0.35, -0.1];
export const BRACE_POLE_SHARE = 1;
/**
 * The share of the aim (0 to 1) over which the left hand comes onto the grip: after the right is
 * up, and off it first as the gun comes down (overlap).
 */
export const SUPPORT_LATE: [number, number] = [0.3, 0.95];

/**
 * The body behind the sights, radians at full aim: the spine and the chest forward (the lean of a
 * man braced on his shots), the neck forward and the head back up onto the sights, the shoulders
 * forward (protracted) and up, the right a little more. Each breathes on its own wave (leanIn()).
 */
export const BRACE_LEAN = {
  spine: 0.05,
  chest: 0.08,
  neck: 0.28,
  head: -0.26,
  reach: [0.08, 0.1],
  shrug: [0.24, 0.3],
};

/**
 * The Hunter's free left arm while his pistol is out in his right (loosen()), radians: how far each
 * joint wanders (the upper arm forward and out, the elbow, the wrist up and round) and at what pace
 * (Hz, none a multiple of another), and how much more the elbow bends.
 */
export const FREE_ARM = {
  amp: [0.12, 0.09, 0.11, 0.09, 0.08],
  hz: [0.97, 1.31, 1.13, 1.63, 1.21],
  bend: -0.12,
};
