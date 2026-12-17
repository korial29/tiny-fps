// The armour a rank wears in a ranked room (conquest; the user, 2026-12-17: the marine starts
// without armour and gains its pieces with his rank, rank/data.ts ARMOR_STEPS): which plates of
// the suit each piece brings (COVER), and the combat helmet's numbers.
import type { ArmorPiece } from '../../../shared/rank/data';
import { COVER } from '../regions/types';

/**
 * The plates each piece brings: the chest plate the trunk's and the legs' (the suit's body), the
 * shoulder pads the bells and the arms' plates. The helmet none: it is a piece of its own (helmet.ts).
 */
export const PIECE_COVER: Record<ArmorPiece, number> = {
  helmet: COVER.HEAD,
  chest: COVER.CHEST | COVER.LEGS,
  shoulders: COVER.ARMS,
};

/**
 * The combat helmet's shell, in the head joint's frame (metres, -z the front; the man's skull runs
 * from 1.555 to 1.803 m, the head joint at 1.62, about 0.16 wide and 0.2 deep at the brow): its
 * middle, its half width, height over the middle and depth, the exponents of its outline seen from
 * above and of its dome, and how far its sides flare out at the ear guards' foot (a share).
 */
export const HELMET = {
  c: [0, 0.072, 0.01] as [number, number, number],
  r: [0.096, 0.117, 0.114] as [number, number, number],
  e: [2.2, 2.3] as [number, number],
  flare: 0.05,
};

/**
 * Its lower edge, by the turn from the front (radians): the brow's height across the front, down
 * over the ears to the ear guards' foot, up a little to the nape; the turns where each starts and
 * ends its fall or rise.
 */
export const EDGE = {
  brow: 0.088,
  ear: -0.004,
  nape: 0.032,
  /** The brow runs straight to `fall[0]`, falls to the ear guard by `fall[1]`. */
  fall: [0.62, 1.12] as [number, number],
  /** The ear guard ends at `rise[0]`, the nape's height reached at `rise[1]`. */
  rise: [1.95, 2.45] as [number, number],
};

/**
 * The rim, a rolled bead along the edge: the shell's thickness, how far the bead stands out of
 * the shell, how high the liner shows inside, and the gap between the bead and the shell over it.
 */
export const RIM = { thick: 0.007, out: 0.0035, liner: 0.026, step: 0.003 };

/** The shell's colour as a share of the team's plates, and the rim's and the liner's. */
export const SHELL_SHADE = 0.82;
export const RIM_COLOR = [0.09, 0.09, 0.1];
export const LINER = [0.05, 0.05, 0.055];

/**
 * By level of detail (0 far, 1 near, 2 close): points round, rows up the shell, and points round
 * the bead (2: its bottom and top only); whether the liner shows inside (not far off).
 */
export const HELMET_DETAIL = [
  { round: 12, up: 3, bead: 2, liner: false },
  { round: 20, up: 5, bead: 4, liner: true },
  { round: 32, up: 8, bead: 6, liner: true },
];

/**
 * The Hunter's own armour split into the pieces (hunter/model.ts part names, by their start): his
 * rib guard with the chest plate and his shin plates and knee caps with it, as the marine's legs;
 * his shoulder plates with the shoulder pads; his mask's crest and optics with the helmet (without
 * them the mandibles and the grille stay on his skullcap: a half mask; without the whole mask his
 * head was a bare egg). His bracers, boots and nets are his and stay.
 */
export const HUNTER_COVER: readonly (readonly [part: string, cover: number])[] = [
  ['Rib guard', COVER.CHEST],
  ['Shin plates', COVER.LEGS],
  ['Shin seams', COVER.LEGS],
  ['Patella', COVER.LEGS],
  ['Shoulder plates', COVER.ARMS],
  ['Cranial shell', COVER.HEAD],
  ['Temple', COVER.HEAD],
  ['Swept temple', COVER.HEAD],
  ['Rangefinder', COVER.HEAD],
];

/**
 * The ninja's helmet (the user, 2026-12-17: his own style, the face readable): a hachigane, a
 * steel plate on a cloth band round the hood over the brow. Heights over the head joint (metres):
 * the band's bottom and top, the plate's middle and half height; the plate's half turn round the
 * head (radians from the front), how far the band and the plate stand off the skull, the plate's
 * thickness and how square its corners are (a superellipse's exponent).
 */
export const HACHIGANE = {
  band: [0.097, 0.117] as [number, number],
  plate: [0.106, 0.017] as [number, number],
  turn: 0.82,
  off: [0.005, 0.008] as [number, number],
  thick: 0.004,
  corner: 5,
};
/** The band's cloth, the plate's steel. */
export const BAND_CLOTH = [0.07, 0.07, 0.08];
export const PLATE_STEEL = [0.5, 0.52, 0.56];
/** By level of detail: points round the band, across the plate, and rows up the plate. */
export const HACHIGANE_DETAIL = [
  { round: 10, across: 6, up: 3 },
  { round: 18, across: 10, up: 5 },
  { round: 28, across: 16, up: 7 },
];
