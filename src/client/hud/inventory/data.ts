// The character screen's armour inventory (the user, 2026-12-19): a Diablo-style paper doll round
// the 3D figure of a ranked room (conquest), one framed slot per piece of ARMOR_STEPS
// (shared/rank/data.ts) with a pixel-art icon of that class's own piece (art.ts). The tuned numbers:
// the icons' size, the padlock, where each slot stands on the body, and the slots' look.
import type { ArmorPiece } from '../../../shared/rank/data';

/** The classes that wear armour, by their key in UNLOCKS (profile/class.ts classKey()); the xeno wears none. */
export type Wearer = 'marine' | 'ninja' | 'hunter';

/**
 * An icon's side, in its own pixels (the user, 2026-12-31: his own pictures, at their own grain, for
 * more detail than the 64 of 2026-12-19): the tallest piece, 98, and an empty pixel all round. Shown at
 * a whole multiple of its size, or halved (box-averaged once) where it does not fit.
 */
export const ICON_SIDE = 100;

/** The dark line round a locked silhouette and the padlock, as round the insignia (profile/data.ts INSIGNIA.OUTLINE). */
export const OUTLINE = '#0c0f13';

/** A locked piece: its icon's silhouette, filled flat, and the padlock's shackle, body and keyhole. */
export const LOCKED = {
  FILL: '#3d4a58',
  SHACKLE: '#c3ccd5',
  BODY: '#8d9aa7',
  HOLE: OUTLINE,
} as const;

/** The padlock over a locked icon's bottom right: 's' shackle, 'b' body, 'h' keyhole. */
export const PADLOCK = [
  '..sss..',
  '.s...s.',
  '.s...s.',
  'bbbbbbb',
  'bbbhbbb',
  'bbbhbbb',
  'bbbbbbb',
];

/** The padlock's pixel, in the icon's pixels: on the full icon, on the halved one. */
export const PADLOCK_SCALE = { FULL: 3, HALF: 2 } as const;

/**
 * Where each slot points on the body (the user, 2026-12-19: the slot by the part it covers, a thin
 * line to it): the part's height over the feet and its offset across the picture (metres, + to
 * the viewer's right), and the side of the picture the slot stands on. Helmet and chest plate on
 * the left, the shoulder pads on the right: slots stacked on one side would overlap in the short
 * picture of a narrow screen. The Hunter stands taller (his own framing, render/shots.ts
 * HUNTER_FRAME). Taken on the combat-ready stances (ready/, the user, 2026-12-21).
 */
export const DOLL: Record<Wearer, Record<ArmorPiece, { y: number; x: number; right: boolean }>> = {
  marine: {
    helmet: { y: 1.6, x: -0.02, right: false },
    chest: { y: 1.15, x: -0.1, right: false },
    shoulders: { y: 1.31, x: 0.2, right: true },
  },
  ninja: {
    helmet: { y: 1.55, x: 0.03, right: false },
    chest: { y: 1.12, x: -0.06, right: false },
    shoulders: { y: 1.31, x: 0.27, right: true },
  },
  hunter: {
    helmet: { y: 1.82, x: 0.08, right: false },
    chest: { y: 1.36, x: -0.05, right: false },
    shoulders: { y: 1.5, x: 0.38, right: true },
  },
};

/** The slots' look, in the screen's own colours (hud/lobby.ts). */
export const SLOT = {
  BG: '#0b1117',
  /** A locked slot's frame. */
  EDGE: '#26323e',
  /** An owned slot's frame and its glow. */
  GOLD: '#e8d9a8',
  GLOW: '#ffd45a',
  /** Focus and hover. */
  ACCENT: '#f7782a',
  /** The line to the body: lit when owned. */
  LIT: '#5ad17a',
  /**
   * The icon's size in a slot: a share of the picture's height, rounded down to a whole multiple
   * of the icon's canvas (crisp pixels), from once to MAX times; the halved icon in a picture too
   * short for once; the slot's frame and padding round it, px (TIGHT
   * in a picture of SHORT or less).
   */
  SIZE: { SHARE: 19, MAX: 2, PAD: 6, TIGHT: 2 },
  /** The slots' distance from the picture's sides, px. */
  INSET: 10,
  /** A picture this high or less (px) shows a locked slot's rank beside it, not under it. */
  SHORT: 280,
} as const;
