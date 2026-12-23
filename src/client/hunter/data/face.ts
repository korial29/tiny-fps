// The Hunter's bare head as numbers (model/face.ts, crown.ts, locks.ts and bare.ts sculpt it), after
// his face on the HUD (face/hunter.ts; the user, 2026-12-23). The head is drawn at the size of the
// drawing it was sculpted at, its chin at 1.586 and -z ahead, then SEAT brings it to its own size;
// mirrored left to right.
import type { Vec3 } from '../../mesh';

/**
 * How the sculpted head sits under the helmet (the user, 2026-12-23: too big, it must fit inside):
 * its size against the sculpture's across, up and ahead, and the height its chin (`chin` there)
 * comes to in the build space, where the helmet closes on it, the eyes behind the visor's two slots.
 * The helmet sits low, its chin on the chest: bare, the head is held `lift` higher, on a neck that
 * shows (the user, 2026-12-23: no neck).
 */
export const SEAT = { size: [0.78, 0.74, 0.78] as Vec3, chin: 1.586, at: 1.579, lift: 0.05 };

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
  [1.68, 0.114, 0.172, 0.126, 8],
  [1.72, 0.12, 0.168, 0.152, 7],
  [1.77, 0.121, 0.164, 0.178, 6],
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
  [10, 0.075],
  [9, 0.2],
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
export const MOUTH = { y: 1.686, wide: 0.054, high: 0.0246, deep: 0.045, droop: 0.01 };
/**
 * Its teeth: x, the root's and the tip's heights, the half width, how far behind the lips' surface the
 * root and the tip are: rooted in the gums, inside the opening (the user, 2026-12-23: the fangs
 * stuck out past the lips). The canines first.
 */
export const TEETH: [number, number, number, number, number, number][] = [
  [0.0254, 1.7114, 1.6704, 0.009, 0.017, 0.012],
  [0.0152, 1.6606, 1.6835, 0.0064, 0.02, 0.015],
  [0.0056, 1.7147, 1.6991, 0.0057, 0.018, 0.015],
  [0.0154, 1.7131, 1.6958, 0.0053, 0.018, 0.014],
  [0.0389, 1.7032, 1.6876, 0.0053, 0.014, 0.01],
  [0.0045, 1.6598, 1.6721, 0.0047, 0.022, 0.018],
  [0.0344, 1.663, 1.677, 0.0048, 0.016, 0.012],
];

/**
 * The hide's tiger stripes, each a thin leaf laid on it: from (turn from the front in radians,
 * height), where it is widest, to its point, and the half width.
 */
export const STRIPES: [number, number, number, number, number][] = [
  [0.06, 1.912, 0.075, 1.872, 0.0042],
  [0.22, 1.906, 0.16, 1.867, 0.0046],
  [0.42, 1.9, 0.3, 1.87, 0.0046],
  [0.66, 1.892, 0.5, 1.877, 0.004],
  [1.6, 1.8, 0.86, 1.785, 0.005],
  [1.6, 1.766, 0.74, 1.75, 0.0055],
  [1.55, 1.73, 0.8, 1.718, 0.005],
  [1.45, 1.695, 0.86, 1.684, 0.0044],
  [1.3, 1.652, 0.8, 1.65, 0.004],
  [0, 1.815, 0.13, 1.822, 0.0026],
  [0, 1.802, 0.12, 1.809, 0.0026],
];

/** The crown's band of plates over the brow, to the temples: its lower edge's height ahead and at its ends, how high it is, how far it stands off the skull, its half turn. */
export const BAND = {
  front: 1.898,
  temple: 1.852,
  high: 0.034,
  off: 0.013,
  /** How far each plate's lower edge comes down to a point. */
  point: 0.014,
  plates: 9,
  turn: 1.62,
};
/**
 * The crown's spikes, short and laid back to pass under the helmet's dome: the turn from the front
 * (radians), the root's height, the length, the half width along the band and across it, and how
 * far they lean out of the skull and back, to one up.
 */
export const SPIKES: [number, number, number, number, number, number, number][] = [
  [0, 1.914, 0.132, 0.031, 0.016, 0, 0.62],
  [0.42, 1.91, 0.108, 0.027, 0.015, 0.05, 0.6],
  [0.83, 1.898, 0.088, 0.025, 0.014, 0.15, 0.5],
  [1.24, 1.882, 0.068, 0.023, 0.013, 0.3, 0.45],
];
/**
 * The dreadlocks on the top of the head (the user, 2026-12-23), both sides alike: combed back from
 * behind the crown, or from the middle of the scalp, over the skull, then down over the ones
 * under them. The root's turn from the front and how far it is from the crown's top (1 its rim),
 * the turn at which the lock leaves the skull, the length it hangs, how far out, its bronze rings.
 */
export const TOP_LOCKS: [number, number, number, number, number, number[]][] = [
  [0.16, 0.93, 3.0, 0.4, 0.12, [0.42, 0.62]],
  [0.48, 0.95, 2.72, 0.34, 0.115, [0.5]],
  [0.82, 0.96, 2.45, 0.42, 0.12, [0.38, 0.55]],
  [1.16, 0.97, 2.18, 0.36, 0.11, [0.48, 0.7]],
  [1.48, 0.98, 1.92, 0.4, 0.1, [0.4]],
  [1.62, 0.99, 1.66, 0.35, 0.075, [0.36, 0.52]],
  [0.3, 0.45, 2.86, 0.37, 0.145, [0.35, 0.5]],
  [0.95, 0.5, 2.58, 0.4, 0.145, [0.45]],
  [1.5, 0.55, 2.31, 0.33, 0.14, [0.4, 0.58]],
  [1.9, 0.6, 2.04, 0.37, 0.125, [0.5]],
  [1.62, 0.72, 1.8, 0.41, 0.095, [0.44, 0.66]],
];
/** The height on the sculpture where the top's locks leave the skull, and the ones under them come out of it. */
export const LEAVE = 1.856;
export const UNDER = 1.836;

/**
 * The neck's rings, from the shoulders up into the jaw, in the build space: height, half width, depth
 * ahead and behind of the head's axis. A column narrower than the jaw (the user, 2026-12-23: too
 * thick, a cone), about as big round as his biceps, the trapezius leaving it low; its foot goes into the bust's skin (BUST).
 */
export const NECK: [number, number, number, number][] = [
  [1.56, 0.178, 0.116, 0.143],
  [1.57, 0.157, 0.106, 0.133],
  [1.577, 0.135, 0.1, 0.125],
  [1.587, 0.106, 0.092, 0.115],
  [1.6, 0.082, 0.084, 0.104],
  [1.615, 0.07, 0.079, 0.097],
  [1.635, 0.0655, 0.076, 0.091],
  [1.675, 0.0635, 0.071, 0.086],
  [1.725, 0.059, 0.06, 0.074],
];
/** The heights the neck turns between: with the chest up to the first, the neck's bone at the next, the head from the last. */
export const NECK_TURN = [1.6, 1.65, 1.7];
/**
 * Its two cords (the sternomastoids) from the breastbone to behind the jaw: from (turn from the
 * front, height) to, how far they stand out and their half width in radians; then the Adam's
 * apple's height, size, half width and how far out.
 */
export const CORD = { from: [0.22, 1.565], to: [1.45, 1.69], out: 0.004, wide: 0.3 };
export const APPLE = { y: 1.625, high: 0.013, turn: 0.2, out: 0.0035 };
/** The band under the jaw, in its shadow, where the body's hide turns to the face's grey: from, how high. */
export const JAW_GREY = [1.638, 0.03];
/**
 * The bust under the bare neck: the body's own skin, whose neck is a stump cut for the helmet as wide
 * as his face. Over the height `from` (fitted) it is flattened by `flat`, all within `near` of the
 * axis, none `fade` further; the stump, over `stump`, goes down inside the neck.
 */
export const BUST = { from: 1.78, flat: 0.3, near: 0.17, fade: 0.08, stump: 1.86 };
/**
 * The net's hem at the collarbones (the user, 2026-12-23: discreet, no black collar): half its opening
 * across and ahead, its width as a share of it (3.5 mm, a cord's), how far it lies off the skin, and
 * its colour, between the cords' and the hide's.
 */
export const COLLAR = { wide: 0.2, deep: 0.145, band: 0.02, off: 0.0012 };
export const HEM: Vec3 = [0.2, 0.17, 0.12];
