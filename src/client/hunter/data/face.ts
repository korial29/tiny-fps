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
 * shows (the user, 2026-12-23: no neck). Larger since the shoulders are broad (the user, 2026-12-24:
 * more in harmony with the body), and `back` of its place, clear of the mask's dished cheeks.
 */
export const SEAT = {
  size: [0.8, 0.8, 0.81] as Vec3,
  ...{ chin: 1.586, at: 1.579, lift: 0.011, back: 0.013 },
};

/**
 * Its hide is the body's (hide.ts; the user, 2026-12-23: the face in the body's colour too): how dark the
 * hollows and the lips are of it, the scalp under the dreadlocks, and how thickly its face takes the
 * body's round spots, of what the neck does (the user, 2026-12-24: the face smooth against the body).
 */
export const SHADE = 0.42;
export const SCALP: Vec3 = [0.06, 0.085, 0.055];
export const FACE_SPOTS = 1.6;
export const NECK_SPOTS = 1.6;
/** How much more his face takes of the body's darker blotches, as a limb does. */
export const BLOTCH = 0.16;
/** The crown's plates and spikes, the bracers' worn metal (2026-12-24; blue-black horn before): in their grooves and at their foot, on their faces. */
export const WORN: Vec3 = [0.045, 0.045, 0.042];
export const WORN_LIGHT: Vec3 = [0.165, 0.17, 0.16];
/** The sockets' black, the mouth's gums and throat, the fangs' bone and their roots. */
export const SOCKET: Vec3 = [0.012, 0.014, 0.02];
export const GUM: Vec3 = [0.2, 0.075, 0.105];
export const THROAT: Vec3 = [0.04, 0.012, 0.02];
export const BONE: Vec3 = [0.86, 0.83, 0.74];
export const ROOT: Vec3 = [0.5, 0.42, 0.33];
/** The eyes' glow (layer -2), dim (the user, 2026-12-24: neon, they took all the attention): the rim, the iris, the hot core. */
export const EYE_RIM: Vec3 = [0.015, 0.07, 0.17];
export const EYE_BLUE: Vec3 = [0.05, 0.33, 0.55];
export const EYE_CORE: Vec3 = [0.42, 0.74, 0.86];

/**
 * The skull's rings from under the jaw to the crown: height, half width, depth ahead and behind of
 * the head's axis, and the rows from the ring before at the near level (half as many far). A finer oval
 * from the cheekbones down to a slim chin (the user, 2027-01-01: "un visage plus fin et bouche plus fine
 * aussi"; 0.1235 wide at the cheekbones, 0.098 at the jaw before), the skull the same from 1.86 up.
 */
export const RINGS: [number, number, number, number, number][] = [
  [1.632, 0.056, 0.05, 0.07, 0],
  [1.604, 0.054, 0.105, 0.076, 2],
  [1.586, 0.034, 0.148, 0.078, 2],
  [1.592, 0.042, 0.166, 0.08, 2],
  [1.615, 0.058, 0.173, 0.09, 4],
  [1.645, 0.082, 0.174, 0.108, 6],
  [1.68, 0.1, 0.172, 0.126, 8],
  [1.72, 0.108, 0.168, 0.152, 7],
  [1.77, 0.1125, 0.164, 0.178, 6],
  [1.82, 0.119, 0.163, 0.2, 8],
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

/** The eyes: their inner and outer corners (x, y), how high they open, how far in the socket they sit and bulge. Less slanted and a little more open (the user, 2027-01-01: "adoucir le regard, un peu moins froncé"). */
export const EYE = {
  inner: [0.034, 1.8045],
  outer: [0.085, 1.822],
  open: 0.0122,
  in: 0.013,
  bulge: 0.007,
};
/** The socket round the eye: how much longer and higher than it, how deep, and how far its blue reaches. */
export const HOLLOW = { long: 1.32, high: 1.95, deep: 0.029 };
/**
 * The brow ridge over each socket, in the hide: its points (x, y), its half thickness there, how far it stands out.
 * Fine (the user, 2027-01-01: "affiner arcades sourcils"; 0.022 thick at most before, a roll over the
 * face), its slant softer since (the user, the same day: a little less of a frown).
 */
export const BROW: [number, number, number, number][] = [
  [0.002, 1.824, 0.0075, 0.007],
  [0.03, 1.8265, 0.0118, 0.0065],
  [0.06, 1.8375, 0.0132, 0.0045],
  [0.089, 1.8455, 0.011, -0.0015],
  [0.111, 1.8445, 0.003, -0.0065],
];

/** The nose: its bridge's and its tip's heights, its half width, how far out the tip stands. */
export const NOSE = { top: 1.835, tip: 1.777, wide: 0.019, out: 0.029 };
/** Its two slits: the ends (x, y) and the half width. */
export const SLIT: [number, number, number, number, number] = [0.006, 1.768, 0.017, 1.781, 0.0036];

/** The muzzle round the mouth, the cheekbones, the hollows under them, the jaw's corners: middle (x, y), reach (x, y), how far out. */
export const BUMPS: [number, number, number, number, number][] = [
  [0, 1.692, 0.05, 0.036, 0.018],
  [0.104, 1.768, 0.022, 0.018, 0.014],
  [0.086, 1.716, 0.02, 0.026, -0.018],
  [0.096, 1.664, 0.02, 0.02, 0.002],
  [0, 1.662, 0.042, 0.01, 0.004],
  [0, 1.607, 0.029, 0.02, 0.018],
  [0.05, 1.883, 0.035, 0.02, 0.004],
];

/**
 * The furrows in the hide (the user, 2026-12-24: smooth, a mask), as his muscles cut the body's: from the
 * nose's wing round the mouth, under the cheekbone twice, down the chin's side, over the brow; from (x, y)
 * to (x, y), the half width, how deep.
 */
export const FURROWS: [number, number, number, number, number, number][] = [
  [0.023, 1.768, 0.062, 1.712, 0.0085, 0.0045],
  [0.062, 1.712, 0.064, 1.672, 0.0075, 0.004],
  [0.062, 1.752, 0.1, 1.724, 0.0075, 0.005],
  [0.08, 1.708, 0.103, 1.69, 0.006, 0.0045],
  [0.042, 1.648, 0.029, 1.612, 0.0055, 0.004],
  [0, 1.872, 0.06, 1.884, 0.0055, 0.0045],
];

/** The mouth: its middle's height, half width and half height, how deep it opens, its corners' droop. Fine (the user, 2027-01-01; 0.054 by 0.0246 before, gaping). */
export const MOUTH = { y: 1.686, wide: 0.046, high: 0.0145, deep: 0.036, droop: 0.008 };
/**
 * Its teeth: x, the root's and the tip's heights, the half width, how far behind the lips' surface the
 * root and the tip are: rooted in the gums, inside the opening (the user, 2026-12-23: the fangs
 * stuck out past the lips). The canines first, out by the mouth's corners and short (the user, 2027-01-01;
 * at 0.0216 and 0.026 long before).
 */
export const TEETH: [number, number, number, number, number, number][] = [
  [0.0302, 1.698, 1.6795, 0.006, 0.017, 0.012],
  [0.013, 1.6708, 1.6815, 0.0045, 0.02, 0.015],
  [0.0048, 1.703, 1.6955, 0.0044, 0.018, 0.015],
  [0.0131, 1.702, 1.694, 0.0041, 0.018, 0.014],
  [0.0212, 1.7, 1.692, 0.0041, 0.014, 0.01],
  [0.0038, 1.6705, 1.676, 0.0037, 0.022, 0.018],
  [0.0215, 1.6715, 1.678, 0.0038, 0.016, 0.012],
];

/**
 * The brow's stripes (the cheeks take the body's spots since 2026-12-24), each a thin leaf laid on it: from (turn from the front in radians,
 * height), where it is widest, to its point, and the half width.
 */
export const STRIPES: [number, number, number, number, number][] = [
  [0.06, 1.912, 0.075, 1.872, 0.0042],
  [0.22, 1.906, 0.16, 1.867, 0.0046],
  [0.42, 1.9, 0.3, 1.87, 0.0046],
  [0.66, 1.892, 0.5, 1.877, 0.004],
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
 * The crown's spikes, short, no two alike (the user, 2026-12-24) and laid back to pass under the
 * helmet's dome: the turn from the front (radians, his right positive), the root's height, the length,
 * the half width along the band and across it, how far they lean out of the skull and back, to one up,
 * and how thick they still are where they end, of their foot: a broken one, blunt.
 */
export const SPIKES: [number, number, number, number, number, number, number, number][] = [
  [0.03, 1.912, 0.074, 0.03, 0.017, 0, 0.55, 0],
  [0.43, 1.908, 0.054, 0.029, 0.016, 0.06, 0.6, 0],
  [-0.4, 1.909, 0.034, 0.028, 0.016, 0.04, 0.5, 0.5],
  [0.82, 1.897, 0.036, 0.024, 0.015, 0.2, 0.4, 0],
  [-0.85, 1.896, 0.056, 0.026, 0.015, 0.14, 0.62, 0],
  [1.23, 1.881, 0.04, 0.023, 0.013, 0.34, 0.5, 0],
  [-1.21, 1.882, 0.028, 0.022, 0.013, 0.28, 0.4, 0],
];
/**
 * The locks' body round the skull (the user, 2026-12-24: they thinned the head): how much thicker than the
 * helmet's each is, metres of radius; how far off the scalp the first row and the second lie; how far
 * the side ones swell out at the cheek and the jaw before they fall.
 */
export const LOCK = { fat: 0.0035, lie: [0.015, 0.028], swell: [0.038, 0.03] };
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
/** The heights the locks go ahead with the head between (HEAD_AHEAD), none of it at the lower: they lie on him. */
export const TRAIL = [1.35, 1.75];
/** The height on the sculpture where the top's locks leave the skull, and the ones under them come out of it. */
export const LEAVE = 1.856;
export const UNDER = 1.836;

/**
 * The neck's rings, from the shoulders up into the jaw, in the build space: height, half width, depth
 * ahead and behind of the head's axis. A column, no cone (the user, 2026-12-23),
 * nearly as wide as the jaw so the head does not sit on a stalk (2026-12-25), its sides flowing into the
 * trapezius in a short curve; its foot goes into the bust's skin (BUST).
 */
export const NECK: [number, number, number, number][] = [
  [1.56, 0.18, 0.116, 0.143],
  [1.57, 0.162, 0.106, 0.133],
  [1.577, 0.144, 0.1, 0.125],
  [1.587, 0.116, 0.092, 0.115],
  [1.6, 0.093, 0.083, 0.104],
  [1.615, 0.082, 0.0785, 0.097],
  [1.635, 0.078, 0.076, 0.091],
  [1.675, 0.076, 0.071, 0.086],
  [1.725, 0.068, 0.06, 0.074],
];
/** The heights the neck leans ahead between, from the trapezius up to the head's place (HEAD_AHEAD): about 17 degrees. */
export const LEAN = [1.565, 1.632];
/** The heights the neck turns between: with the chest up to the first, the neck's bone at the next, the head from the last. */
export const NECK_TURN = [1.6, 1.65, 1.7];
/**
 * Its two cords (the sternomastoids) from the breastbone to behind the jaw: from (turn from the
 * front, height) to, how far they stand out and their half width in radians; then the Adam's
 * apple's height, size, half width and how far out.
 */
export const CORD = { from: [0.22, 1.565], to: [1.45, 1.69], out: 0.004, wide: 0.3 };
export const APPLE = { y: 1.625, high: 0.013, turn: 0.2, out: 0.0035 };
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
