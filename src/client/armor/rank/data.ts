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
 * The combat helmet (the user, 2026-12-17: a rounded shell over the skull; redrawn 2026-12-19 after
 * his film still and CAD views: a tall team-coloured dome on a wide grey band with a squared brim
 * over the brow, deep grey ear guards with a round ear cup, and a cheek frame down to a chin cup,
 * the face left open). The dome's surface, in the head joint's frame (metres, -z the front; the
 * man's skull runs from 1.555 to 1.803 m, the head joint at 1.62, about 0.16 wide and 0.2 deep at
 * the brow): its middle, its half width, height over the middle and depth, the exponents of its
 * outline seen from above and of its dome (over 2: boxy-rounded, not a ball), and how far its
 * sides flare out below the middle (a share).
 */
export const HELMET = {
  c: [0, 0.07, 0.012] as [number, number, number],
  r: [0.098, 0.134, 0.115] as [number, number, number],
  e: [2.5, 2.6] as [number, number],
  flare: 0,
};

/**
 * The band's lower edge, by the turn from the front (radians): the brim's height across the brow
 * (just over the eyebrows), down at the temple, behind the ear guard, to the skirt's foot, and the
 * nape's; the turns where each starts and ends its fall or rise.
 */
export const EDGE = {
  brow: 0.08,
  ear: 0.036,
  nape: 0.036,
  /** The brow runs straight to `fall[0]`, falls to the skirt's foot by `fall[1]`. */
  fall: [0.8, 0.98] as [number, number],
  /** The skirt's foot ends at `rise[0]`, the nape's height reached at `rise[1]`. */
  rise: [2.2, 2.6] as [number, number],
};

/**
 * The band over the dome's foot: how far it stands out of the dome (the step at their seam), its
 * wall's thickness inside, how high the liner shows inside, the bevel of its corners; the seam's
 * height at the front and at the back.
 */
export const BAND = { out: 0.006, thick: 0.006, liner: 0.02, bevel: 0.002, seam: [0.13, 0.12] };

/**
 * The brim: how far its lip juts out of the band at the brow (1 to 1.5 cm on the reference), its
 * lip's height, the rise of its top back into the band, and the turns where it starts to narrow
 * and ends (radians from the front).
 */
export const BRIM = { out: 0.013, h: 0.011, rise: 0.006, turn: [0.5, 0.86] as [number, number] };

/**
 * The ear guards, one wide shell from the nape round to just in front of each ear: the turn of
 * its front edge (cut straight down), its top and its foot (jaw level; `nape` higher behind), how far it stands out of
 * the dome's surface (at the ears; `back` less at the nape), how far its middle bulges out, its
 * half thickness, how much its foot tucks in (`napeTuck` more at the nape, round toward the neck), and the exponent of its section (a rounded box).
 */
export const GUARD = {
  front: 1.08,
  top: 0.052,
  foot: -0.036,
  nape: -0.022,
  out: 0.014,
  back: 0.006,
  bulge: 0.005,
  half: 0.006,
  tuck: 0.007,
  napeTuck: 0.01,
  e: 5,
};

/** The ear cup on each guard: its turn and height, its radius, how far it stands out; the grille's radius. */
export const CUP = { turn: 1.66, y: 0.006, r: 0.026, out: 0.008, grille: 0.015 };

/**
 * The cheek frame: from the guard's front edge at `from` (height), down along the jaw to the chin
 * cup under and in front of the chin (its height, how far ahead and how wide round it); the
 * strap's half width and half thickness, the cup's half width.
 */
export const CHEEK = {
  from: 0,
  chin: -0.06,
  ahead: 0.1,
  wide: 0.06,
  half: 0.0095,
  thick: 0.0045,
  cup: 0.014,
};

/**
 * The vents on the band's front (LOD 2): two columns this far either side of the middle (a turn),
 * each of three groups of three slits; a slit's half width (a turn), its height and the pitch of
 * the slits and of the groups, the lowest group's height over the brim's top.
 */
export const VENTS = {
  col: 0.2,
  half: 0.07,
  slit: 0.0016,
  pitch: 0.003,
  group: 0.0105,
  over: 0.006,
};

/**
 * The vent block on the back of the band (LOD 1 up): its half turn round the back, its height,
 * how far under the seam and how far it stands out of the band; its slits close up (LOD 2), a
 * run each side of the middle: the run's middle and half turn, how many, their height, the
 * lowest's height over the block's foot and their pitch.
 */
export const BACK_VENT = {
  half: 0.5,
  h: 0.026,
  under: 0.006,
  out: 0.005,
  slit: { at: 0.24, half: 0.16, n: 4, h: 0.002, over: 0.0055, pitch: 0.0045 },
};

/** The upright ribs on the back of the band (LOD 2): their turns either side of the back, half width, how far they stand out, their foot and top. */
export const RIBS = { at: 0.14, w: 0.003, out: 0.004, from: 0.056, to: 0.084 };

/** The dome's colour as a share of the team's plates; the band's, the guards', the slits', the ear cups' grilles and the liner's. */
export const SHELL_SHADE = 0.82;
export const BAND_COLOR = [0.2, 0.2, 0.215];
export const GUARD_COLOR = [0.3, 0.3, 0.315];
export const SLIT = [0.04, 0.04, 0.045];
export const GRILLE = [0.12, 0.12, 0.13];
export const LINER = [0.05, 0.05, 0.055];

/**
 * By level of detail (0 far, 1 near, 2 close): points round the dome and the band, rows up the
 * dome, points along each guard and round its section, points along the cheek frame and round
 * its strap; whether the liner, the brim, the ear cups and the back vent show (not far off), and
 * the slits (close only).
 */
export const HELMET_DETAIL = [
  {
    round: 12,
    up: 2,
    along: 5,
    section: 4,
    strap: 3,
    strapSection: 4,
    liner: false,
    fine: false,
    slits: false,
  },
  {
    round: 20,
    up: 4,
    along: 9,
    section: 8,
    strap: 6,
    strapSection: 4,
    liner: true,
    fine: true,
    slits: false,
  },
  {
    round: 32,
    up: 6,
    along: 14,
    section: 10,
    strap: 10,
    strapSection: 6,
    liner: true,
    fine: true,
    slits: true,
  },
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
