// The ninja's bombs as numbers (model.ts builds them, fuse.ts lights and throws them): metres, in
// each bomb's own frame, its middle at the origin and its fuse up.
import type { Vec3 } from '../../mesh';
import type { Beat } from './flow';

/** The shells' radii (m), the explosive one 9 cm across. */
export const BOMB_R = 0.045;
export const SMOKE_BOMB_R = 0.04;
/** The end of the explosive one's fuse, which burns. */
export const FUSE: Vec3 = [0.005, 0.073, 0];

/** Fired clay, and the hemp cord round it. */
export const CLAY = [0.36, 0.18, 0.1];
export const HEMP = [0.66, 0.52, 0.3];

/** By level of detail: the shell's sides and rows, a cord's sides and the steps over its back. */
export const DETAIL = [
  [9, 5, 8, 2],
  [12, 7, 14, 2],
  [22, 11, 18, 2],
];
/** How far a cord stands out of the shell, and half its width (m). */
export const ROPE = [0.0038, 0.0042];

export const [HOT, EMBER] = [
  [3.2, 2.1, 0.9],
  [2.6, 1.1, 0.25],
];
/** The sparks off the end at each level of detail, each one's life (s), how far it flies (m). */
export const SPARKS = [0, 2, 3];
export const [LIFE, FAR] = [0.22, 0.034];

/**
 * In flight a bomb is drawn this much larger, to read at a distance: its foes have to see it come.
 * It grows to it over its first metres (GROWN), not at once as it leaves the hand.
 */
export const FLYING = 1.5;
export const GROWN = 1.2;

/**
 * The shell's fired clay worked per pixel (glsl.ts, the user, 2026-12-10: it read as a flat colour):
 * its vertices carry their place on the unit sphere in their colour, CLAY plus SPREAD times it, so
 * the grain stays on the shell as it turns in the hand and tumbles in flight, and another program
 * shows CLAY nearly as it is.
 */
export const SPREAD = 0.02;
/** Its mottle: two rates (a unit sphere's) and how far it moves the tone. */
export const MOTTLE = [2.3, 6, 0.45];
/** The kiln's smoke: its patches' rate, how high up the shell it gathers from, its darkest shade, how much. */
export const SOOT = [2.6, 0.25, [0.34, 0.31, 0.3], 0.85] as const;
/**
 * The clay's grain (the user, 2026-12-10: grainy, a rough granular shell as coarse clay cast in
 * sand): raised grains, the grit that still shows in his own hand, then coarse and fine, each its rate, share of the tone and height (m); its pits
 * (rate, threshold, shade, depth in m).
 */
export const GRIT = [13, 0.32, 0.0005];
export const GRAIN = [34, 0.45, 0.0003];
export const FINE = [80, 0.3, 0.00012];
export const PITS = [26, 0.8, 0.4, 0.00018];
/** The pale grog in it: rate, threshold, colour, share. */
export const GROG = [95, 0.87, [0.6, 0.47, 0.34], 0.55] as const;
/** Its Blinn-Phong strength and exponent: a dull sheen, burnished a little. */
export const CLAY_SPEC = [0.1, 14];
/**
 * The hemp cord's twist worked per pixel the same way: its vertices carry across it (-1 to 1) and
 * the sine and cosine of their way round its turn, HEMP plus SPREAD times them. Its strands a
 * turn, how far one leans over the cord's width (of a strand), how deep its grooves are (m).
 */
export const STRANDS = 80;
export const TWIST = 1.6;
export const GROOVE = 0.0004;
/** Its Blinn-Phong strength and exponent: dry fibre, matt. */
export const HEMP_SPEC = [0.05, 8];

/** How far a cord's back sinks into the clay. */
export const SUNK = 0.0006;
/** The cord's turns round the shell (close and near; far, one less), and how far they lean (rad). */
export const [TURNS, TURN_LEAN] = [3, 0.62];
/** The knot over the mouth, and the fuse out of it (lathed profiles, [radius, length]), leaning (rad). */
export const KNOT: [number, number][] = [
  [0.01, -0.005],
  [0.0085, 0.003],
  [0, 0.0055],
];
export const FUSE_CORD: [number, number][] = [
  [0.0034, -0.004],
  [0.0028, 0.024],
  [0, 0.0255],
];
export const FUSE_LEAN = 1.36;
/** The fuse's burnt end: how far down it from its tip, and its shade; the rest of it. */
export const BURNT = [0.006, 0.4, 1.6];

/**
 * The smoke bomb's shell: rows (4 and this a level), its half height; its band and the fuse's
 * collar (radius, thickness, height); its fuse (length, radii, lean in rad).
 */
export const SMOKE_SHELL = { rows: 3, half: 0.037, more: [2, 3] };
export const BAND = [0.0395, 0.004, 0];
export const COLLAR = [0.008, 0.004, 0.036];
export const SMOKE_FUSE_LONG = 0.028;
export const SMOKE_FUSE_RADII = [0.0035, 0.003];
export const SMOKE_FUSE_LEAN = 1.35;

/** A grain of light's lathed profile and sides round. */
export const GRAIN_PROFILE: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
];
export const GRAIN_SIDES = 4;
/**
 * The burning end: its radius, its flicker (two [share, rate]), its spin (rad/s); a spark's
 * spread up (0.55 + a hash), its fall, its width, how long its streak is (of its width), and the
 * hash's seeds.
 */
export const FLAME_R = 0.0036;
export const FLAME_FLICKER = [0.25, 61, 0.15, 97];
export const FLAME_SPIN = 20;
export const SPARK_UP = 0.55;
export const SPARK_FALL = 0.02;
export const SPARK_W = 0.0011;
export const SPARK_STREAK = 4;
export const SPARK_SEEDS = [31, 7, 13];
/** A bomb tumbling in flight: its rates about up and across (rad/s); its fuse's glow, of its size. */
export const TUMBLE = [3, 11];
export const GLOW = 2;

/** The coil (-1) and the follow-through (1). */
export const SWING: Beat[] = [
  [-0.333, 0],
  [-0.2, -0.72],
  [-0.1, -1],
  [0, 0.25],
  [0.09, 1],
  [0.19, 0.85],
  [0.33, 0.12],
  [0.43, -0.16],
  [0.55, 0.04],
  [0.66, 0],
];
/** Where the weight takes the hips: right, up, ahead (m). */
export const WEIGHT: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.22, 0.05, -0.07, -0.09],
  [-0.12, 0.05, -0.1, -0.11],
  [-0.02, 0, -0.07, 0.06],
  [0.08, -0.04, -0.11, 0.2],
  [0.18, -0.05, -0.14, 0.21],
  [0.34, 0.01, -0.06, 0.04],
  [0.46, 0.02, -0.01, -0.02],
  [0.66, 0, 0, 0],
];
/**
 * The feet: how far each has gone to its place in the throw (STANCE), its height (m) and its sole's
 * pitch (radians). The back one is set first, then the front one strides; the back heel comes up as
 * the weight leaves it, and they go back one after the other.
 */
export const FRONT: Beat[] = [
  [-0.27, 0, 0, 0],
  [-0.2, 0.15, 0.1, 0.2],
  [-0.11, 0.65, 0.1, -0.2],
  [-0.03, 1, 0, 0],
  [0.26, 1, 0, 0],
  [0.34, 0.6, 0.06, 0.2],
  [0.43, 0, 0, 0],
];
export const BACK: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.28, 0.5, 0.04, 0.1],
  [-0.22, 1, 0, 0],
  [-0.06, 1, 0, 0.1],
  [0.06, 1, 0.08, 0.6],
  [0.18, 1, 0.09, 0.7],
  [0.32, 1, 0, 0.1],
  [0.43, 0.9, 0.01, 0.1],
  [0.52, 0.4, 0.04, 0.1],
  [0.6, 0, 0, 0],
];
/** Where the feet stand in the throw, from under the hips: to the right and ahead (m). */
export const STANCE = { front: [-0.12, 0.36], back: [0.13, -0.2] };
/** The lean to the pouch at the right hip. */
export const LEAN: Beat[] = [
  [0.14, 0],
  [0.34, 0.15],
  [0.43, 0.13],
  [0.62, 0],
];
/** How long each joint comes before (hips) or after (chest, head) the swing, seconds. */
export const LEAD = { hips: 0.04, spine: 0.015, chest: -0.012, head: -0.05 };
/** How much later still the late ones are by the end of the settle. */
export const DRAG = 2.5;
/** How far each turns about the body's up and folds forward, coiled and through (radians). */
export const TURN = { hips: [0.5, 0.36], spine: [0.22, 0.2], chest: [0.42, 0.34] };
export const FOLD = { hips: [-0.04, 0.16], spine: [0.1, 0.24], chest: [0.16, 0.28] };
/** How far the chest tips over the side the weight is on (radians). */
export const TIP = 0.12;

/**
 * The draw from the sash as the bombs come to hand (motions.ts DRAW, the user, 2026-12-10), as the
 * others see him: the trunk turns right to the sash at the hip, leans over to it and bows a little,
 * then comes back round past its rest and settles: radians about up (right negative), over to the
 * right and forward, by seconds. Each joint takes its share, the hips first (LEAD).
 */
export const DRAW_TRUNK: Beat[] = [
  [0, 0, 0, 0],
  [0.1, -0.09, 0.05, 0.04],
  [0.22, -0.2, 0.12, 0.1],
  [0.3, -0.17, 0.1, 0.08],
  [0.42, 0.05, -0.03, -0.015],
  [0.52, -0.015, 0.01, 0.005],
  [0.62, 0, 0, 0],
];
export const DRAW_SHARE = { hips: 0.35, spine: 0.35, chest: 0.5 };
/** The share of the hips' that is left running: the stride has them. */
export const DRAW_RUNNING = 0.4;
/** The head's glance down at the sash, radians, by seconds (after the chest). */
export const DRAW_GLANCE: Beat[] = [
  [0, 0],
  [0.16, 0.08],
  [0.28, 0.12],
  [0.42, -0.03],
  [0.54, 0.01],
  [0.64, 0],
];
/** The hips' sway onto the right leg: right and up (m), by seconds. */
export const DRAW_HIPS: Beat[] = [
  [0, 0, 0],
  [0.12, 0.02, -0.01],
  [0.24, 0.035, -0.022],
  [0.4, -0.008, -0.004],
  [0.52, 0.003, 0],
  [0.62, 0, 0],
];
/** The left hand through it, off its place at rest (right, up, ahead; m): as the others see it, and in his own view. */
export const DRAW_FREE_LEFT: Beat[] = [
  [0, 0, 0, 0],
  [0.14, -0.042, -0.007, 0.042],
  [0.26, -0.06, -0.01, 0.06],
  [0.42, 0.005, -0.008, -0.01],
  [0.54, 0, 0.003, 0.003],
  [0.62, 0, 0, 0],
];
export const DRAW_OWN_LEFT: Beat[] = [
  [0, 0, 0, 0],
  [0.16, -0.01, 0.015, 0.02],
  [0.28, -0.015, 0.025, 0.025],
  [0.44, 0.004, -0.005, -0.003],
  [0.62, 0, 0, 0],
];

/** The speed from which his legs keep their stride through a throw (m/s). */
export const STRIDES = 3;

/** The left hand through a throw, off its place at rest (right, up, ahead; m), as the others see it. */
export const FREE_LEFT: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.22, -0.06, 0.3, 0.2],
  [-0.1, -0.04, 0.6, 0.38],
  [-0.01, -0.2, 0.42, 0.2],
  [0.08, -0.26, 0.14, -0.1],
  [0.18, -0.22, 0.06, -0.28],
  [0.33, -0.1, 0.04, -0.06],
  [0.45, 0.02, 0.05, 0.08],
  [0.56, 0.01, -0.01, 0.01],
  [0.66, 0, 0, 0],
];
/** The same in his own view (camera space): up ahead to balance the cocked arm, then drawn in and down. */
export const OWN_LEFT: Beat[] = [
  [-0.333, 0, 0, 0],
  [-0.21, 0.02, 0.06, 0.07],
  [-0.1, 0.04, 0.14, 0.14],
  [-0.01, -0.03, 0.05, 0.05],
  [0.09, -0.06, -0.06, -0.04],
  [0.2, -0.05, -0.075, -0.05],
  [0.36, 0.005, -0.01, 0],
  [0.46, 0.01, 0.018, 0.015],
  [0.57, 0, -0.005, 0],
  [0.66, 0, 0, 0],
];
/** Under this weight, the throw does not take the body. */
export const UNTAKEN = 0.002;
/** How far the head nods through after the chest, and how much of the trunk's pitch and yaw the neck and the head each take back to keep the eyes on the mark. */
export const NOD = 0.12;
export const [EYES_PITCH, EYES_YAW] = [0.42, 0.45];
/** How far the weight moves the hips running (of WEIGHT), and how much more standing. */
export const WEIGHED = [0.35, 0.65];
/** The step's knee: how far up its way is. */
export const KNEE_UP = 0.3;
/** How much of the body the underhand toss takes. */
export const TOSS = 0.65;
/** The others' view of the left hand at rest: its drift with his breath, each way [metres, Hz, phase]. */
export const DRIFT = [
  [0.015, 0.19, 2],
  [0.01, 0.25, 0.6],
  [0.02, 0.31, 1.1],
];
/**
 * The bomb hanging in the hand at rest: the shoulder's droop and its give with each breath; the
 * upper arm's swing and sway; the forearm's bend and its swing ([rad, Hz, phase] of each wave).
 */
export const WEIGH = {
  droop: 0.03,
  give: [0.012, 0.25, 0],
  swing: [0.06, 0.43, 0],
  sway: [0.025, 0.29, 1],
  bend: 0.12,
  fore: [0.08, 0.43, -0.9],
};
