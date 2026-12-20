// The face sprites' shapes and the mood's timings as numbers (sprite.ts, beast.ts, hunter.ts and
// mood.ts): pixels of the FW by FH sprite, seconds for the mood.

/** The sprite's middle column, between the two middle pixels. */
export const MID = 11.5;
/** The runner's head, an egg: its half width, its middle row, its half height above and below it. */
export const HEAD_RX = 9.6;
export const HEAD_Y = 15;
export const HEAD_UP = 13;
export const HEAD_DOWN = 12.6;
/** Her jaw narrows to the chin from this row, this much a row. */
export const JAW_FROM = 16;
export const JAW_NARROW = 0.05;
/** The outline round it, past this share of its radius (squared). */
export const OUTLINE = 0.84;
/** The xenomorph's head: a dome this half wide down to this row, round about this row and this half high; then the jaw narrowing this much over this many rows to a snout. */
export const BEAST_W = 8.6;
export const BEAST_DOME_TO = 12;
export const BEAST_DOME_Y = 11.5;
export const BEAST_DOME_H = 10.5;
/** The xenomorph drawn at 36 by 44, this many pixels a design pixel (the user, 2026-12-20). */
export const BEAST_SCALE = 1.5;
/**
 * Its inner jaw thrust out of the mouth on an ouch, a rage and the shout, in pixels (the user,
 * 2026-12-20: a small second mouth with its own lip and tiny teeth, not a pale blob): k the
 * outline, l its lip of chitin, t a tooth, m the mouth, c its chin.
 */
export const BEAST_INNER = ['.kkkkk.', 'klllllk', 'ktmtmtk', 'kmmmmmk', 'kccccck', '.kkkkk.'];
export const SNOUT = 5.4;
export const SNOUT_LEN = 15;
/** The Hunter's head: this half wide, a dome round this row and this half high; his chin narrowing this much a row past its first. */
export const HUNTER_W = 6.5;
export const HUNTER_DOME_Y = 12;
export const HUNTER_DOME_H = 9;
export const CHIN_NARROW = 0.5;
/**
 * The Hunter drawn finer (the user, 2026-12-20: "le 36x44 est parfait"): his face in the 24 by 29
 * design's coordinates (a pixel's centre at its integer index), drawn this many pixels a design
 * pixel, 36 by 44, shown twice over in the HUD's box.
 */
export const HUNTER_SCALE = 1.5;
/** His dreadlocks, three a side: the column, the first and last row, the rows of a copper band. */
export const HUNTER_DREADS: [number, number, number, number[]][] = [
  [1, 8, 27, [18]],
  [3, 6, 28, [13]],
  [5, 8, 25, []],
];
/** The spikes of his crown, left half mirrored: the tip's column and row, the base's row, half the base's width. */
export const HUNTER_SPIKES: [number, number, number, number][] = [
  [11.5, -0.4, 8.0, 2.2],
  [7.6, 2.4, 8.0, 1.8],
  [4.5, 4.4, 8.5, 1.6],
  [2.6, 6.2, 8.8, 1.2],
];
/** His open mouth's fangs (the user, 2026-12-19: no mandibles, fangs in the mouth): the column and length of each, upper and lower. */
export const HUNTER_FANGS_UP: [number, number][] = [
  [8.9, 2.2],
  [10.1, 1.3],
  [11.5, 1.0],
  [12.9, 1.3],
  [14.1, 2.2],
];
export const HUNTER_FANGS_DOWN: [number, number][] = [
  [9.3, 1.6],
  [10.8, 1.0],
  [12.2, 1.0],
  [13.7, 1.6],
];
/**
 * The mood: a hit from nearer ahead than this (the side's share) enrages, and shows this long; a
 * grin, this long; the eyes glance somewhere new after this long, and up to this much longer.
 */
export const AHEAD = 0.5;
export const HIT_HOLD = 1;
export const GRIN_HOLD = 1.5;
export const GLANCE = 0.5;
export const GLANCE_MORE = 0.6;
/**
 * The key light (the user, 2026-12-19: a realistic face): its direction, toward the upper left
 * and ahead, as a unit vector (x right, y down, z toward us); and where a ramp of 2, 3 or 5
 * colours steps up, as shares of the light caught.
 */
export const KEY = [-0.55, -0.45, 0.7].map((v, _, a) => v / Math.hypot(...a));
/** The light every surface gets, the key light's share past it. */
export const AMBIENT = 0.2;
export const KEY_STEPS: Record<number, readonly number[]> = {
  2: [0.5],
  3: [0.35, 0.8],
  5: [0.22, 0.5, 0.78, 0.93],
};
