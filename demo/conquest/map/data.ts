// The conquest's map (the user, 2026-12-16): the dictator's planet seen from above, split into
// the territories the factions fight over, after the Dune 2000 campaign map but all tiny-fps's
// own: Highline's megacity, Landfall's coast, Tranquility's moon, Seraphfall's rift and the
// dictator's palace on its volcano. Its world is a picture since 2027-01-01 (the user: "more
// detailed, prettier, full screen"): art.ts, made by scripts/art/conquest_map.py. The numbers here
// are the map's tuning; the territories' outlines are in shapes.data.ts.

/** The canvas, in map pixels: the picture's own, two screen pixels each on a 1920 screen. */
export const W = 960;
export const H = 540;

/** A point on the map, in map pixels. */
export interface Pt {
  x: number;
  y: number;
}

/** The moon in the space corner, large enough to hold Tranquility's three sectors: its centre and radius. */
export const MOON = { x: 874, y: 103, r: 83 };

/** The overlays' colours: the routes, the highlight of a target (the UI's orange). */
export const PAL = {
  outline: '#0b0a0d',
  starDim: '#4a5670',
  shimmer: '#e4fbff',
  windowOff: '#1d1e22',
  lavaHi: '#ffd070',
  ember: '#ffb04a',
  route: '#f4ead0',
  lit: '#ffffff',
  target: '#f7782a',
  hatch: '#ffd08a',
  /** The crests' plates: dark, a capital's framed in light; their shadow. */
  plate: 'rgba(11, 10, 13, 0.82)',
  frame: '#f4ead0',
  shadow: 'rgba(0, 0, 0, 0.45)',
} as const;

/** A crest's cell, in map pixels (its 11 x 12 cells make a 22 x 24 shield), and its plate's margin. */
export const CREST_CELL = 2;
export const CREST_PAD = 2;

/** Pixels kept clear between two territories that are not neighbours, so they never touch. */
export const GAP = 3;

/**
 * Tranquility's sectors round the moon's centre, each from its angle (degrees, y down, 0 east)
 * to the next one's: Dust Basin faces the coast, Silent Ridge the rift, Crater Rim the east.
 */
export const MOON_SECTORS: readonly { id: string; from: number }[] = [
  { id: 'dust-basin', from: 45 },
  { id: 'silent-ridge', from: 165 },
  { id: 'crater-rim', from: 285 },
];

/**
 * The links between territories that share no border, drawn as dotted routes: from a point of
 * the first to a point of the second. Landfall reaches the moon from its launch pad and its
 * wrecks; the moon looks down on the rift.
 */
export const LINKS: readonly { a: string; b: string; from: Pt; to: Pt }[] = [
  { a: 'salt-flats', b: 'crater-rim', from: { x: 716, y: 336 }, to: { x: 932, y: 150 } },
  { a: 'wreck-point', b: 'dust-basin', from: { x: 616, y: 424 }, to: { x: 836, y: 166 } },
  { a: 'silent-ridge', b: 'broken-nave', from: { x: 802, y: 84 }, to: { x: 664, y: 116 } },
  { a: 'silent-ridge', b: 'bell-ruins', from: { x: 806, y: 112 }, to: { x: 652, y: 210 } },
];

/**
 * The territories' overlay: alphas out of 255 and colours. Ownership reads at a glance from
 * anywhere in a territory (the user, 2026-12-16, after Dune's campaign map): a wash over the whole
 * of it, denser along a 2-pixel border; a neutral one untinted inside a grey dashed line. The wash
 * was about 40 %, which hid the picture: lighter inside and a wider, denser band since 2027-01-01.
 */
export const TINT = {
  outline: '#0b0a0d',
  /** A neutral territory's dashed line: the dashes, the gaps between them. */
  neutral: '#e6e8ec',
  neutralLine: 235,
  neutralGap: 150,
  /** An owned territory's border, in pixels, and the shade line inside it. */
  border: 2,
  shade: 190,
  /** The wash along the border and inside: its two dither levels' alpha, the share (of 16) at the first. */
  edgeWash: [128, 92, 8],
  veil: [44, 44, 8],
  /** Pixels in from the border where the wash is denser. */
  band: 9,
} as const;

/**
 * A replay's pace, in seconds a change: the arrow drawn from the attacker (an enemy's change
 * only), the new colour spreading from the border, a pause before the next change, long enough to
 * read its caption (the user, 2027-01-01: clearer events; a press still ends it at once).
 */
export const REPLAY = { arrow: 0.6, spread: 1, hold: 0.9, lead: 0.3 } as const;

/** The offered targets flash this many times a second. */
export const FLASH_RATE = 1.6;

/** A raid's arrow comes in from this far away, out of the wild. */
export const RAID_REACH = 77;
