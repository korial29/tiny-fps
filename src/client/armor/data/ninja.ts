// The ninja's jacket, straps, belly plates and belt as numbers (regions/ninja.ts cuts them out of
// his skin). The user, 2026-12-25: the archer of the Dictator's teleport scene, "take up the details
// of his armour and accessories", in place of the scale breastplate, the brown sash and the collar
// (2026-11-13 to 2026-12-06). Metres on the man's rest skin, colours linear.

/** The leather of his straps, ties and edges; the lacquered belly plates, a warm grey-brown; the belt's blued steel. */
export const LEATHER = [0.2, 0.108, 0.055];
export const LACQUERED = [0.27, 0.215, 0.165];
export const BLUED = [0.15, 0.19, 0.245];
/** The crossed jacket's borders, a shade over the suit's slate (SLATE, ninja/data/mask.ts). */
export const BORDER = [0.175, 0.203, 0.255];

/**
 * A strap is the skin between two parallel planes, so it runs straight over the chest, the shoulder
 * and the back: the height `y` where its middle crosses the body's middle, how much it climbs a metre
 * across, its width, how far it stands off the skin.
 */
export interface Strap {
  y: number;
  climb: number;
  w: number;
  off: number;
}
/** The two leather straps in an X, meeting high on the breastbone, each over a shoulder and under the other arm. */
export const STRAP: Strap = { y: 1.345, climb: 1.2, w: 0.021, off: 0.0085 };
/** The jacket's borders, crossed at the breast: his left side's over, down to the right of the belt; the other's from the neck down to it. */
export const LAPEL: Strap = { y: 1.372, climb: 2.5, w: 0.03, off: 0.0038 };

/**
 * The belly's soft plates, one over the next down to the belt: the lowest's foot, how many, their
 * pitch, how far each reaches up under the one over it, half their turn round the belly (degrees),
 * how far off the skin the top one stands and how much less each one down; the gap they leave to the
 * straps over them.
 */
export const BELLY_BANDS = {
  y: 1.066,
  n: 5,
  pitch: 0.041,
  lap: 0.007,
  turn: 52,
  off: 0.012,
  step: 0.0016,
  gap: 0.012,
};
/** A plate's rolled foot, as a share of its colour's. */
export const BAND_CREST = 1.45;

/** The light steel of his knee caps and shin guards, and its rolled rim (a share of it). */
export const POLISHED = [0.36, 0.385, 0.42];
export const POLISHED_RIM = 1.5;
/**
 * The shin guards (the user, 2026-12-25: light steel strapped over dark boots; near black since
 * 2026-11-13): their foot and their top at the middle of the shin, how much the top drops and the
 * foot rises to the sides (m), half their turn round the shin, how far off the boot they stand and
 * how much more down their middle, a ridge `keel` degrees wide.
 */
export const SHIN = {
  y: [0.155, 0.412],
  drop: 0.045,
  lift: 0.02,
  turn: 58,
  off: 0.011,
  ridge: 0.006,
  keel: 26,
};
/** The two leather straps that hold each shin guard round the calf: their heights, their width, how far off the boot. */
export const SHIN_STRAPS = { at: [0.225, 0.33], w: 0.016, off: 0.0052 };
/** The knee caps: the knee's outline (Region.round), how far off the skin their edge stands, over the trousers, and how much more their middle. */
export const CAP = {
  round: [46, 0.507, 0.044] as [number, number, number],
  off: 0.021,
  dome: 0.013,
};
