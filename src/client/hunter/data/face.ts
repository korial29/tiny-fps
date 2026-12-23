// The Hunter's bare head as numbers (model/face.ts, model/crown.ts and model/bare.ts sculpt it), after
// his face on the HUD (face/hunter.ts; the user, 2026-12-23): metres in the head's build space, where
// his chin is at 1.586 and -z ahead; fit() lifts it as the helmet (HEAD_RISE). Mirrored left to right.
import type { Vec3 } from '../../mesh';

/** Its colours: the hide, its shade, its light and its stripes; the plates and spikes, their lit edge. */
export const SKIN: Vec3 = [0.47, 0.495, 0.535];
export const SKIN_SHADE: Vec3 = [0.22, 0.235, 0.27];
export const SKIN_LIGHT: Vec3 = [0.7, 0.72, 0.75];
export const STRIPE: Vec3 = [0.09, 0.1, 0.125];
export const HORN: Vec3 = [0.075, 0.09, 0.12];
export const HORN_LIGHT: Vec3 = [0.3, 0.35, 0.43];
/** The sockets' black, the mouth's gums and throat, the fangs' bone and their roots. */
export const SOCKET: Vec3 = [0.012, 0.014, 0.02];
export const GUM: Vec3 = [0.2, 0.075, 0.105];
export const THROAT: Vec3 = [0.04, 0.012, 0.02];
export const BONE: Vec3 = [0.86, 0.83, 0.74];
export const ROOT: Vec3 = [0.5, 0.42, 0.33];
/** The eyes' glow (layer -2): the rim, the iris, the hot core. */
export const EYE_RIM: Vec3 = [0.02, 0.2, 0.75];
export const EYE_BLUE: Vec3 = [0.1, 0.62, 1];
export const EYE_CORE: Vec3 = [0.75, 0.97, 1];

/**
 * The skull's rings from under the jaw to the crown: height, half width, depth ahead and behind of
 * the head's axis, and the rows from the ring before at the near level (half as many far).
 */
export const RINGS: [number, number, number, number, number][] = [
  [1.632, 0.066, 0.05, 0.07, 0],
  [1.604, 0.066, 0.105, 0.076, 2],
  [1.586, 0.05, 0.148, 0.078, 2],
  [1.592, 0.06, 0.166, 0.08, 2],
  [1.615, 0.08, 0.173, 0.09, 4],
  [1.645, 0.102, 0.174, 0.108, 6],
  [1.68, 0.115, 0.172, 0.135, 8],
  [1.72, 0.121, 0.168, 0.165, 7],
  [1.77, 0.124, 0.165, 0.188, 6],
  [1.82, 0.124, 0.163, 0.2, 8],
  [1.86, 0.121, 0.156, 0.2, 5],
  [1.9, 0.113, 0.139, 0.188, 4],
  [1.931, 0.095, 0.116, 0.157, 3],
  [1.957, 0.062, 0.077, 0.104, 3],
  [1.97, 0, 0, 0, 3],
];
/** The rings' roundness: a superellipse's exponent, 2 an ellipse, more a box. */
export const ROUND = 2.25;
/** The columns' turn from the front (radians): so many of this step, then of the next. */
export const COLUMNS: [number, number][] = [
  [15, 0.04],
  [15, 0.05],
  [7, 0.26],
];

/** The eyes: their inner and outer corners (x, y), how high they open, how far in the socket they sit and bulge. */
export const EYE = {
  inner: [0.034, 1.803],
  outer: [0.094, 1.836],
  open: 0.0145,
  in: 0.006,
  bulge: 0.008,
};
/** The socket round the eye: how much longer and higher than it, how deep, and how far its blue reaches. */
export const HOLLOW = { long: 1.22, high: 1.75, deep: 0.021 };
/** The brow ridge over each socket: its points (x, y), its half thickness there, how far it stands out. */
export const BROW: [number, number, number, number][] = [
  [0.004, 1.828, 0.01, 0.02],
  [0.03, 1.831, 0.0145, 0.019],
  [0.06, 1.849, 0.0155, 0.016],
  [0.092, 1.866, 0.013, 0.01],
  [0.116, 1.872, 0.007, 0.002],
];

/** The nose: its bridge's and its tip's heights, its half width, how far out the tip stands. */
export const NOSE = { top: 1.835, tip: 1.777, wide: 0.021, out: 0.029 };
/** Its two slits: the ends (x, y) and the half width. */
export const SLIT: [number, number, number, number, number] = [0.006, 1.768, 0.017, 1.781, 0.0036];

/** The muzzle round the mouth, the cheekbones, the hollows under them: middle (x, y), reach (x, y), how far out. */
export const BUMPS: [number, number, number, number, number][] = [
  [0, 1.695, 0.058, 0.045, 0.026],
  [0.096, 1.768, 0.03, 0.024, 0.016],
  [0.098, 1.705, 0.024, 0.03, -0.009],
  [0, 1.655, 0.05, 0.012, 0.006],
  [0, 1.607, 0.035, 0.02, 0.02],
  [0.05, 1.883, 0.035, 0.02, 0.004],
];

/** The mouth: its middle's height, half width and half height, how deep it opens, its corners' droop. */
export const MOUTH = { y: 1.689, wide: 0.066, high: 0.0215, deep: 0.05, droop: 0.012 };
/**
 * Its teeth: x, the root's and the tip's heights, the half width, how far the root is set in from
 * the lips' line and how far out of it the tip comes. The canines first, over the lower lip.
 */
export const TEETH: [number, number, number, number, number, number][] = [
  [0.032, 1.714, 1.648, 0.0118, 0.004, 0.007],
  [0.0185, 1.662, 1.692, 0.0078, 0.008, -0.004],
  [0.0068, 1.713, 1.694, 0.0066, 0.008, -0.004],
  [0.0188, 1.713, 1.69, 0.0062, 0.008, -0.004],
  [0.0485, 1.707, 1.686, 0.0062, 0.006, -0.001],
  [0.0055, 1.662, 1.675, 0.0055, 0.012, -0.01],
  [0.041, 1.667, 1.68, 0.0056, 0.01, -0.006],
];

/** The hide's tiger stripes: from (x, y) to (x, y), the half width. */
export const STRIPES: [number, number, number, number, number][] = [
  [0.007, 1.908, 0.009, 1.872, 0.0042],
  [0.026, 1.9, 0.02, 1.866, 0.0046],
  [0.05, 1.893, 0.036, 1.866, 0.0046],
  [0.076, 1.888, 0.058, 1.874, 0.004],
  [0.122, 1.79, 0.092, 1.783, 0.0046],
  [0.122, 1.757, 0.086, 1.748, 0.0048],
  [0.119, 1.722, 0.084, 1.716, 0.0046],
  [0.112, 1.688, 0.088, 1.68, 0.004],
  [0.094, 1.64, 0.07, 1.648, 0.0036],
  [0, 1.814, 0.016, 1.82, 0.0026],
  [0, 1.801, 0.015, 1.807, 0.0026],
];

/** The crown's band of plates: its lower edge's height ahead, at the temples and behind, its width ahead and behind, how far it stands off the skull. */
export const BAND = {
  front: 1.898,
  temple: 1.85,
  back: 1.804,
  high: [0.034, 0.064],
  off: 0.013,
  /** How far each plate's lower edge comes down to a point. */
  point: 0.014,
  plates: 14,
};
/**
 * The crown's spikes: the turn from the front (radians), the root's height, the length, the half
 * width along the band and across it, and how far they lean out from upright (0 up, 1 straight out).
 */
export const SPIKES: [number, number, number, number, number, number][] = [
  [0, 1.912, 0.14, 0.036, 0.017, 0.1],
  [0.48, 1.91, 0.108, 0.031, 0.016, 0.22],
  [0.94, 1.896, 0.084, 0.028, 0.015, 0.38],
  [1.42, 1.872, 0.066, 0.026, 0.014, 0.5],
  [1.92, 1.866, 0.066, 0.026, 0.014, 0.6],
  [2.45, 1.862, 0.07, 0.028, 0.014, 0.75],
  [Math.PI, 1.862, 0.075, 0.03, 0.014, 0.8],
];
/** The smaller spikes over the crown's top behind the band's: x, z, length, half width, how far back they lean. */
export const TOP_SPIKES: [number, number, number, number, number][] = [
  [0, -0.055, 0.105, 0.027, 0.7],
  [0.05, -0.03, 0.08, 0.024, 0.8],
  [0, 0.02, 0.095, 0.027, 1],
  [0.055, 0.045, 0.075, 0.024, 1.1],
  [0, 0.09, 0.085, 0.027, 1.4],
  [0.084, 0, 0.055, 0.022, 0.9],
  [0.085, 0.075, 0.055, 0.022, 1.2],
  [0.042, 0.115, 0.06, 0.023, 1.5],
];

/** The neck's rings: height, half width, half depth, how far back its middle is; its foot sinks in the yoke. */
export const NECK: [number, number, number, number][] = [
  [1.485, 0.112, 0.1, 0.012],
  [1.515, 0.096, 0.088, 0.012],
  [1.545, 0.088, 0.082, 0.012],
  [1.59, 0.085, 0.082, 0.014],
  [1.64, 0.088, 0.088, 0.016],
  [1.68, 0.09, 0.092, 0.02],
];
