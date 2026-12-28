// The xeno's run on all fours as numbers (fours.ts plays it): metres, seconds and radians unless said.

/** How far the xeno's foot is tipped down from flat on its ball, radians: steep, the arch of its sole showing. */
export const FOOT_UP = 1.0;

/** Floor speeds, m/s: past the first it drops on all fours (a sprint: its run is 12), under the second it stands again. */
export const [DROP, RISE] = [14.4, 12.4];

/**
 * The gaits, per paw (hind left, hind right, fore left, fore right): where in the stride it touches
 * down and the share of the stride it stays down. GALLOP is a cheetah's rotary gallop: the hind
 * pair a beat apart and the fore pair the other way round, a flight between them with the back
 * stretched out and one after with it gathered, the fore paws down for less time. CRAWL is a
 * lizard's trot: the diagonal pairs together, the body bending side to side between them.
 */
export const GALLOP = { at: [0, 0.1, 0.6, 0.5], duty: [0.3, 0.3, 0.22, 0.22] };
export const CRAWL = { at: [0.5, 0, 0, 0.5], duty: [0.55, 0.55, 0.55, 0.55] };

/**
 * Where each paw stands from the middle of the body, ahead and to the right (metres), on a floor
 * then on a wall, the hind legs stretched flat behind there (the user, 2026-11-16); the left ones mirrored.
 */
export const HOME = [
  [
    [-0.3, 0.13],
    [0.22, 0.16],
  ],
  [
    [-0.68, 0.15],
    [0.22, 0.16],
  ],
];
/** The pelvis's place behind the middle of the body: the shoulders end up as far ahead of it. */
export const HALF = 0.26;
/** The pelvis's height off the surface. */
export const HIGH = 0.64;
/** On a wall: the pelvis's distance from it, low so the hind legs lie flat behind, and how far the long foot is tipped off it. */
export const [FLAT, ARCH] = [0.4, 0.35];
/** How fast the body turns from one surface to the next, 1/s. */
export const TURNING = 12;
/** The trunk's tilt on a floor, its front down: the hind legs are the longer. */
export const TILT = 0.3;
/** How high a swinging paw rises, on a floor and on a wall, metres. */
export const LIFT = [0.22, 0.1];
/** The longest a stance is, metres: the arms reach no further. */
export const STANCE = 0.75;
/** The middle of the body over the feet on a wall: the cylinder's. */
export const MID = 0.9;
/** A paw that strays this far from its home is lifted. */
export const STRAY = 0.35;
/**
 * How far its neck is raised off the trunk on a floor, radians, the head still aimed at the look
 * (2026-12-08, the user: the neck far too long; with the short neck the head sank between the
 * shoulders on all fours, its dome's rear into the dorsal tubes).
 */
export const NECK_UP = 0.5;
/** How much of its own pose a body falling off a ceiling keeps as it slashes, and till it lands (hang/). */
export const STRIKES = 0.4;
