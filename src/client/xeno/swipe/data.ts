// The xenomorph's claw swipe (BLOW.CLAW_L, CLAW_R) as numbers: a feral predator's slash, not a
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
 * (0.045 s): the striking shoulder hiked up and back, the arm raised high over and behind the head,
 * the elbow bent, the chest coiled away and down, the head low and forward. Strike (0.073 s, the
 * arm's at 0.083): the arm slashes down and across from high outside, the head lunging forward;
 * past the midline by 0.12 s, it recoils and settles (BACK) into the prowl by SWIPE_END.
 * Channels: 0 the pelvis's turn (+ the striking side forward), 1 the spine's bend (- forward),
 * 2 the chest's turn, 3 its bend, 4 its lean away from the striking side, 5 the neck's bend,
 * 6 the head's (+ face up), 7 the clavicle's hike, 8 its swing forward; the striking upper arm's
 * way in the clavicle's frame, 9 out to its side (- across the body), 10 up, 11 back (- ahead),
 * 12 the elbow's bend, 13 how much of the arm is the swipe's; 14 how much the other arm is a forepaw (PAW),
 * 15 how wide the claws spread (1 wide open), 16 the striking wrist's bend (+ the claws down).
 */
export const SWIPE: Clip = {
  at: [0, 0.045, 0.073, 0.12, 0.2, 0.36],
  keys: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, -0.9, -0.3, 0.9, 0, 0, 0, 0],
    [-0.14, -0.1, -0.42, -0.16, 0.16, -0.12, 0.18, 0.36, -0.3, 0.5, 0.8, 0.4, 1.5, 1, 1, 1, -0.5],
    [0.1, -0.2, 0.22, -0.12, 0, -0.2, 0.26, 0.12, 0.12, -0.1, 0.3, -1, 0.5, 1, 1, 1, 0.2],
    [0.22, -0.26, 0.5, -0.26, -0.16, -0.26, 0.3, -0.06, 0.32, -0.6, -0.55, -0.6, 0.45, 1, 1, 0.5, 0.55],
    [0.04, -0.08, 0.08, -0.06, -0.03, -0.06, 0.08, 0, 0.06, -0.1, -0.8, -0.5, 0.8, 0.55, 0.6, 0.2, 0.15],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, -0.9, -0.3, 0.9, 0, 0, 0, 0],
  ],
  ease: [0, OUT, IN, OUT, SMOOTH, BACK],
  // The hips lead; the spine, the chest and the clavicle a beat behind, then the arm, the head last.
  lag: [0, 0.003, 0.006, 0.006, 0.006, 0.016, 0.02, 0.008, 0.008, 0.01, 0.01, 0.01, 0.01, 0, 0.004, 0, 0.012],
};

/** The other arm braced low and forward as a forepaw, armOf()'s: its lift, out, turn in and elbow. */
export const PAW = [0.85, 0.12, 0.15, 0.95];

/** The claws' curl spread wide open (SWIPE's channel 15 at 1): near flat, the fingers apart. */
export const SPREAD = 0.05;

/**
 * The own view (view.ts): the striking hand (x out on its own side, y up, z ahead of the eye,
 * metres) rises out of the view's upper corner on its side by RAKE_RISE seconds, then slashes along
 * a curve, a quadratic arc from RAKE_WIND bowed ahead and up toward RAKE_BOW, down across to
 * RAKE_END, by RAKE_SLASH seconds, smoothstepped: it crosses the view's centre at the strike's tick
 * (5 ticks); then it comes back to the hang by RAKE_BACK.
 */
export const RAKE_WIND: Vec3 = [0.4, 0.3, 0.3];
export const RAKE_BOW: Vec3 = [0.22, 0.2, 0.82];
export const RAKE_END: Vec3 = [-0.36, -0.36, 0.44];
export const RAKE_RISE = 0.04;
export const RAKE_SLASH = 0.112;
export const RAKE_BACK = 0.3;

/**
 * The own view's hands through the swipe: 0 the striking wrist's bend (radians, + the claws down
 * through the slash: back as it rises, flexed through the strike), 1 how wide its claws spread,
 * 2 how far it hooks them in past the strike, 3 how much the other hand is a low forepaw (VIEW_PAW).
 */
export const RAKE_HANDS: Clip = {
  at: [0, 0.04, 0.083, 0.13, 0.3],
  keys: [
    [0, 0, 0, 0],
    [-0.55, 1, 0, 1],
    [0.25, 1, 0, 1],
    [0.6, 0, 1, 1],
    [0, 0, 0, 0],
  ],
  ease: [0, OUT, SMOOTH, OUT, SMOOTH],
};

/** The other hand low in the view's corner on its side, ahead, claws spread: a forepaw. */
export const VIEW_PAW: Vec3 = [0.3, -0.44, 0.4];
