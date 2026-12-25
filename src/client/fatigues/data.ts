// The marine's combat uniform where he wears no armour (the user, 2026-12-21: his suit without
// armour read as pyjamas): how loose the cloth hangs on his body, then the pieces sewn on it or
// strapped round it. Heights and lifts in metres on the rest pose, angles in degrees round the
// part's loft (skin/lofts.ts), 0 the front, + outward. The user asked for a smooth bust
// (2026-11-09): every piece but the belt's pouches stays within SHALLOW of the body.
import { ARM, LEG, TRUNK } from '../skin/lofts';
import type { Loft } from '../skin/lofts';
import { REGION } from '../skin/head';

const { JACKET, TRIM, PANTS, UPPER, SOLE, BELT, GLOVE } = REGION;

/** A colour: a palette region, a second one and how much of it (the skin's own blend, Skin.cm). */
export type Dye = [region: number, other: number, mix: number];

/** The belt's, the straps' and the laces' webbing; the boots' leather and their soles. */
export const WEBBING = [0.27, 0.24, 0.165];
export const LEATHER = [0.13, 0.12, 0.095];
export const RUBBER = [0.045, 0.043, 0.04];
/** The trousers' cloth, a share of the bare suit's: a shade under the jacket's at any distance. */
export const TROUSERS = 0.78;

/** The most a piece stands out of the body, the belt's pouches and buckle excepted. */
export const SHALLOW = 0.02;

/** The pouches' most: what they hold. */
export const DEEP = 0.036;

/**
 * How far the cloth hangs off the body, [height, metres] down each part: the jacket loose over the
 * belt, close at the neck and the wrists; the trousers full, taken in at the boot.
 */
export const LOOSE = {
  trunk: [
    [0.93, 0.008],
    [0.985, 0.005],
    [1.03, 0.004],
    [1.06, 0.012],
    [1.12, 0.01],
    [1.25, 0.005],
    [1.37, 0.002],
    [1.5, 0.001],
    [1.532, 0],
  ],
  arm: [
    [0.98, 0],
    [1.01, 0.004],
    [1.13, 0.003],
    [1.18, 0.004],
    [1.3, 0.003],
    [1.41, 0.002],
  ],
  leg: [
    [0.425, 0],
    [0.455, 0.003],
    [0.55, 0.004],
    [0.72, 0.008],
    [0.85, 0.006],
    [0.93, 0.008],
  ],
} as const;

/** LOOSE's shape: [height, metres] down each part. */
export type Hang = Record<'trunk' | 'arm' | 'leg', readonly (readonly [number, number])[]>;

/** One piece: a grid of cloth laid on the part `on` between its limits, its rim turned down onto it. */
export interface Piece {
  name: string;
  on: Loft;
  /** Its foot and its top. */
  y: [number, number];
  /** Its two sides; none, it goes all round. */
  a?: [number, number];
  /** On the trunk, sewn on the other side too. */
  pair?: boolean;
  /** How far its face stands off the cloth. */
  lift: number;
  /** Another lift by the share of its height (0 its foot, 1 its top): [share, metres]. */
  shape?: readonly (readonly [number, number])[];
  /** Its face's colour, and its rim's. */
  dye: Dye;
  rim?: Dye;
  /** How round its corners are: the share of its width the ends lose. */
  round?: number;
  /** How far its foot drops at its middle: a flap's point. */
  point?: number;
  /** Its folds: how deep, and the height of one. */
  folds?: [number, number];
  /** Wound: bands of cloth lapping one over the next, [how deep a lap, a band's height, how much they slant round (m)]. */
  wound?: [number, number, number];
  /** Its rows no taller than this (near; half close). */
  row?: number;
  /** The width of its rim, metres. */
  hem?: number;
  /** Lifted level, not square to the skin: a sole's side. */
  level?: boolean;
  /** It hides the skin under it, which is left out there. */
  whole?: boolean;
  /** The least level of detail it shows at (0 far, 1 near, 2 the own eye's and close). */
  from?: number;
  /** Not on the eye's own body: under its near plane, or never in its view. */
  others?: boolean;
}

/** The jacket's and the trousers' cloth, their seams and their reinforcements, all in the team's colour. */
const COAT: Dye = [JACKET, TRIM, 0.18];
const FLAP: Dye = [JACKET, TRIM, 0.7];
/** The yoke's cloth, and its foot across the chest and the back. */
export const YOKE: Dye = [TRIM, SOLE, 0.12];
const SEAM: Dye = [TRIM, SOLE, 0.7];
const PATCH: Dye = [TRIM, SOLE, 0.5];
const LEGS: Dye = [PANTS, PANTS, 0];
const POCKET: Dye = [PANTS, SOLE, 0.18];
const LEG_FLAP: Dye = [PANTS, SOLE, 0.5];
const LEG_SEAM: Dye = [PANTS, SOLE, 0.8];
const WEB: Dye = [BELT, BELT, 0];
const WEB_DARK: Dye = [BELT, SOLE, 0.6];

export const YOKE_FOOT = 1.425;

export const PIECES: Piece[] = [
  // The jacket.
  {
    name: 'yoke',
    on: TRUNK,
    y: [YOKE_FOOT, 1.53],
    lift: 0.006,
    dye: YOKE,
    rim: SEAM,
    others: true,
    whole: true,
  },
  {
    name: 'side panel',
    on: TRUNK,
    y: [1.04, 1.4],
    a: [68, 112],
    pair: true,
    lift: 0.003,
    dye: PATCH,
    others: true,
  },
  {
    name: 'placket',
    on: TRUNK,
    y: [1.035, 1.525],
    a: [-7, 7],
    lift: 0.0075,
    dye: COAT,
    rim: SEAM,
    others: true,
  },
  {
    name: 'zip',
    on: TRUNK,
    y: [1.04, 1.52],
    a: [-1.3, 1.3],
    lift: 0.0095,
    dye: SEAM,
    from: 2,
    others: true,
  },
  {
    name: 'chest pocket',
    on: TRUNK,
    y: [1.265, 1.385],
    a: [17, 46],
    pair: true,
    lift: 0.007,
    dye: COAT,
    rim: SEAM,
    round: 0.12,
    from: 1,
    others: true,
  },
  {
    name: 'chest flap',
    on: TRUNK,
    y: [1.355, 1.395],
    a: [15, 48],
    pair: true,
    lift: 0.011,
    dye: FLAP,
    rim: SEAM,
    point: 0.012,
    others: true,
  },
  {
    name: 'back pleat',
    on: TRUNK,
    y: [1.05, 1.42],
    a: [150, 154],
    pair: true,
    lift: 0.004,
    dye: SEAM,
    from: 1,
    others: true,
  },
  // The waist, over the step between the jacket's colour and the trousers'.
  {
    name: 'hem',
    on: TRUNK,
    y: [0.932, 0.998],
    lift: 0.008,
    shape: [
      [0, 0.012],
      [1, 0.003],
    ],
    dye: COAT,
    rim: SEAM,
    others: true,
  },
  { name: 'belt', on: TRUNK, y: [0.984, 1.034], lift: 0.012, dye: WEB, rim: WEB_DARK },
  {
    name: 'buckle',
    on: TRUNK,
    y: [0.985, 1.033],
    a: [-11, 11],
    lift: 0.019,
    dye: [GLOVE, REGION.UPPER, 0.2],
    rim: [SOLE, SOLE, 0],
    round: 0.1,
  },
  {
    name: 'belt pouch',
    on: TRUNK,
    y: [0.95, 1.035],
    a: [36, 62],
    pair: true,
    lift: 0.032,
    dye: WEB,
    rim: WEB_DARK,
    round: 0.1,
  },
  {
    name: 'pouch flap',
    on: TRUNK,
    y: [1.005, 1.043],
    a: [34, 64],
    pair: true,
    lift: 0.036,
    dye: [BELT, SOLE, 0.3],
    rim: WEB_DARK,
    point: 0.008,
    from: 1,
  },
  // The sleeves.
  {
    name: 'sleeve',
    on: ARM,
    y: [1.0, 1.27],
    lift: 0.003,
    dye: [JACKET, JACKET, 0],
    folds: [0.0055, 0.052],
    row: 0.026,
    from: 1,
    whole: true,
  },
  {
    name: 'elbow',
    on: ARM,
    y: [1.115, 1.24],
    a: [125, 235],
    lift: 0.0085,
    dye: PATCH,
    rim: SEAM,
    round: 0.25,
  },
  { name: 'cuff', on: ARM, y: [0.972, 1.016], lift: 0.006, dye: YOKE, rim: SEAM },
  {
    name: 'badge',
    on: ARM,
    y: [1.29, 1.345],
    a: [62, 118],
    lift: 0.004,
    dye: WEB,
    rim: SEAM,
    round: 0.15,
    from: 1,
    others: true,
  },
  // The trousers.
  {
    name: 'trouser leg',
    on: LEG,
    y: [0.408, 0.63],
    lift: 0.004,
    shape: [
      [0, 0.004],
      [0.1, 0.012],
      [0.2, 0.014],
      [0.34, 0.005],
      [1, 0.003],
    ],
    dye: LEGS,
    folds: [0.006, 0.055],
    row: 0.028,
    whole: true,
  },
  {
    name: 'knee',
    on: LEG,
    y: [0.462, 0.585],
    a: [-58, 58],
    lift: 0.012,
    dye: PATCH,
    rim: SEAM,
    round: 0.25,
  },
  {
    name: 'cargo pocket',
    on: LEG,
    y: [0.655, 0.795],
    a: [52, 128],
    lift: 0.012,
    dye: POCKET,
    rim: LEG_SEAM,
    round: 0.08,
  },
  {
    name: 'cargo flap',
    on: LEG,
    y: [0.765, 0.812],
    a: [49, 131],
    lift: 0.0165,
    dye: LEG_FLAP,
    rim: LEG_SEAM,
    point: 0.012,
  },
  // The boots.
  { name: 'boot cuff', on: LEG, y: [0.372, 0.416], lift: 0.006, dye: [UPPER, SOLE, 0.55], from: 1 },
  {
    name: 'tongue',
    on: LEG,
    y: [0.105, 0.375],
    a: [-30, 30],
    lift: 0.004,
    dye: [SOLE, SOLE, 0],
    from: 1,
  },
  ...[0.13, 0.175, 0.22, 0.265, 0.31, 0.35].map((y, i): Piece => ({
    name: 'lace',
    on: LEG,
    y: [y, y + 0.012],
    a: [-24, 24],
    lift: 0.0075,
    dye: WEB,
    hem: 0.002,
    // Every other one further off.
    from: i % 2 ? 2 : 1,
  })),
  { name: 'boot strap', on: LEG, y: [0.148, 0.168], lift: 0.0065, dye: WEB_DARK, from: 2 },
  {
    name: 'sole',
    on: LEG,
    y: [0.002, 0.034],
    lift: 0.005,
    dye: [SOLE, SOLE, 0],
    level: true,
  },
];

/**
 * The stand-up collar: the gap at the throat (degrees each side), its foot on the shoulders' slope
 * (height), its top at the front and at the back, how far it stands off the neck there and its
 * thickness; its columns by tier.
 */
export const COLLAR = {
  gap: 9,
  foot: 1.527,
  top: [1.56, 1.578] as [number, number],
  off: 0.009,
  thick: 0.005,
  n: [8, 14, 24],
  dye: YOKE,
  rim: SEAM,
};
