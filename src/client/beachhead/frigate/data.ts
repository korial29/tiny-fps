// The frigate far out at sea (the user, 2026-12-31: "make a frigate as scenery far off in the sea"),
// seen from the beach, the bunkers and the barges at 250 to 500 m, where a screen's pixel is about half
// a metre: nothing here is thinner than 0.7 m. The ship's frame: x to the bow, y up from the
// waterline, z to starboard, the origin amidships. Metres; colours are linear RGB.
import type { Vec3 } from '../../mesh';

/**
 * Where it lies, still: the middle of its waterline and its heading's turn. South of the barges' lanes
 * (z 30 to 90, sailed out to x -300), the nearest of it 80 m off them, its bow toward them and a
 * little to the beach, so the beach sees it three-quarters on, clear of the far island.
 */
export const MOORED = { at: [-350, 0, -125] as Vec3, yaw: -1.41 };

/**
 * Mid-dark greys: it reads by its silhouette against the sky, a clear one or a storm's. The side the
 * beach sees is away from the sun, and the flared hull takes the light off the ground: darker paint
 * than the house's, or it would look the paler of the two.
 */
export const TONES = {
  hull: [0.075, 0.085, 0.096],
  boot: [0.05, 0.022, 0.02],
  deck: [0.06, 0.068, 0.073],
  house: [0.2, 0.217, 0.235],
  mast: [0.12, 0.13, 0.142],
  dark: [0.018, 0.021, 0.026],
};
export type Tone = keyof typeof TONES;

/**
 * The hull: its transom, its stem at the waterline and at the deck (the rake), its half beam; how far
 * under the water it goes (no gap over a swell's trough) and the boot topping's top; the deck's height
 * and how much its sheer climbs to the bow from the share `sheer[0]` of its length on; the shares
 * where the waterline and the deck start to narrow and how fast: the deck later, which flares the bow.
 */
export const HULL = {
  stern: -62,
  stem: [54, 64],
  half: 8,
  under: -2.6,
  boot: 1.2,
  deck: 6.2,
  climb: 4,
  sheer: [0.6, 1.6],
  water: { from: 0.45, pow: 1.7, stern: 0.86 },
  edge: { from: 0.62, pow: 2.3, stern: 0.95 },
  /** How the side goes out from the waterline to the deck's edge: over 1, hollow. */
  flare: 1.5,
};
/** The hull's stations, as shares of its length, closer at the bow; and its side's rows over the boot topping. */
export const STATIONS = [
  0, 0.15, 0.3, 0.45, 0.55, 0.63, 0.7, 0.76, 0.82, 0.87, 0.91, 0.95, 0.98, 1,
];
export const ROWS = [0, 0.3, 0.55, 0.8, 1];

/**
 * A block of the superstructure: from `x[0]` aft to `x[1]`, `half` m either side of `z`, its corners cut
 * `cut` m; then up its levels, each [height, in from aft, in from forward, in from the sides], the band
 * under each painted with its tone.
 */
export interface Block {
  x: [number, number];
  z?: number;
  half: number;
  cut: number;
  foot: number;
  up: [y: number, aft: number, fore: number, side: number, tone: Tone][];
}

export const BLOCKS: Block[] = [
  // The hangar, its door dark over the flight deck.
  {
    x: [-37, -13],
    half: 7.5,
    cut: 0.8,
    foot: 6,
    up: [
      [13, 0.6, 0, 0.9, 'house'],
      [13.6, 1.2, 0.6, 1.5, 'house'],
    ],
  },
  { x: [-37.3, -36], half: 4.4, cut: 0.2, foot: 6, up: [[11.6, 0.3, 0, 0.2, 'dark']] },
  // Amidships, lower: the gap in the silhouette, the missile tubes on it.
  { x: [-14, 7], half: 7.5, cut: 0.6, foot: 6, up: [[9.6, 0, 0, 0.5, 'house']] },
  // The boats' bays in its sides, dark.
  ...[-7.1, 7.1].map((z): Block => ({
    x: [-9, 1.5],
    z,
    half: 0.6,
    cut: 0.1,
    foot: 6.4,
    up: [[8.9, 0.6, 0.6, 0.1, 'dark']],
  })),
  // The forward house, its front sloped, then the bridge with its band of windows.
  {
    x: [4, 28],
    half: 7.6,
    cut: 1.6,
    foot: 6,
    up: [
      [13.4, 0.8, 2.6, 1, 'house'],
      [14, 1.4, 3.2, 1.6, 'house'],
    ],
  },
  {
    x: [9, 24.5],
    half: 6.6,
    cut: 1.8,
    foot: 13.6,
    up: [
      [15.4, 0, 0.3, 0, 'house'],
      [16.9, 0.1, 0.9, 0.2, 'dark'],
      [17.8, 0.1, 0.6, 0.1, 'house'],
      [18.3, 0.8, 1.6, 0.8, 'house'],
    ],
  },
  // The mast: a tapered tower, a wider head for the radar's faces, the platform over it.
  {
    x: [9.5, 17.5],
    half: 3.4,
    cut: 1.1,
    foot: 17.6,
    up: [
      [26, 2, 2.4, 1.7, 'mast'],
      [27, 1, 1.4, 0.7, 'house'],
      [30.4, 1.6, 2, 1.3, 'house'],
      [31, 2.4, 2.8, 2, 'dark'],
    ],
  },
  // The funnel, raked aft, its cap black.
  {
    x: [-10, -1],
    half: 3.4,
    cut: 1.1,
    foot: 9.4,
    up: [
      [17.6, 0.2, 2.4, 0.9, 'house'],
      [19.4, 0.1, 2.9, 1.1, 'dark'],
    ],
  },
  // The aft mast on the hangar's front, under the search radar.
  { x: [-19, -15], half: 1.6, cut: 0.5, foot: 13.4, up: [[20.6, 1, 1.1, 0.6, 'mast']] },
  { x: [-18, -16.2], half: 4.6, cut: 0.4, foot: 20.6, up: [[23.4, 0.5, 0, 0.4, 'dark']] },
  // The missile tubes amidships, one pair to each side.
  { x: [0.4, 2.2], z: -3.2, half: 3.2, cut: 0.3, foot: 9.5, up: [[11.8, 0, 0, 0, 'mast']] },
  { x: [2.8, 4.6], z: 3.2, half: 3.2, cut: 0.3, foot: 9.5, up: [[11.8, 0, 0, 0, 'mast']] },
  // The vertical launchers' coaming before the bridge.
  { x: [28.5, 36], half: 4, cut: 0.5, foot: 6, up: [[8.6, 0.3, 0.3, 0.3, 'house']] },
  // The gun's turret on the foredeck, faceted.
  {
    x: [39, 45.5],
    half: 2.3,
    cut: 0.9,
    foot: 6.5,
    up: [
      [8.6, 0, 0, 0, 'house'],
      [10.9, 0.7, 2.6, 0.9, 'house'],
    ],
  },
  // The close-in gun's stand on the hangar's roof.
  { x: [-33, -29.6], half: 1.7, cut: 0.6, foot: 13.4, up: [[15.2, 0.3, 0.3, 0.3, 'house']] },
];

/** Round things: [x, y, z] of the middle, the radius, how much taller than wide. */
export const DOMES: { at: Vec3; r: number; tall: number }[] = [
  // The main radar's ball at the mast's head, the close-in gun's, the two satellite aerials'.
  { at: [13.3, 32.6, 0], r: 2, tall: 1 },
  { at: [-31.3, 16.2, 0], r: 1.2, tall: 1.5 },
  { at: [6.6, 15.4, 4], r: 1.4, tall: 1.1 },
  { at: [6.6, 15.4, -4], r: 1.4, tall: 1.1 },
];

/** Poles: from, to, the half width at each end and the tone. The gun's barrel, the pole mast, its yards, the aft aerial. */
export const POLES: { from: Vec3; to: Vec3; r: [number, number]; tone: Tone }[] = [
  { from: [43, 9.7, 0], to: [51.5, 10.7, 0], r: [0.5, 0.36], tone: 'mast' },
  { from: [13.3, 34, 0], to: [13.3, 41, 0], r: [0.6, 0.38], tone: 'mast' },
  { from: [13.3, 36.6, -3.2], to: [13.3, 36.6, 3.2], r: [0.38, 0.38], tone: 'mast' },
  { from: [13.3, 24.4, -6], to: [13.3, 24.4, 6], r: [0.45, 0.45], tone: 'mast' },
];

/**
 * The helicopter on the flight deck, its nose to the hangar: its body's rings along x from the nose
 * back, [x, height over the deck, half height, half width], the tail boom last; the fin; the rotor's
 * hub and its blades, folded back over the boom.
 */
export const HELICOPTER = {
  at: -45.5,
  body: [
    [3.4, 1.7, 0, 0],
    [3, 1.7, 0.7, 0.7],
    [1.8, 1.9, 1.25, 1.1],
    [-1.6, 2, 1.35, 1.15],
    [-3.6, 2.4, 0.8, 0.7],
    [-8.6, 2.9, 0.4, 0.4],
    [-8.8, 2.9, 0, 0],
  ],
  sides: 8,
  /** The glass at the nose: up to this ring. */
  glass: 2,
};
/** Its square pieces: the fin, the engines' housing and rotor's hub, the folded blades. */
export const HELICOPTER_BLOCKS: Block[] = [
  { x: [-9.6, -7.6], half: 0.38, cut: 0.1, foot: 2.8, up: [[5.4, -0.9, 1.6, 0, 'mast']] },
  { x: [-2, 1.4], half: 0.8, cut: 0.3, foot: 3, up: [[4.1, 0.6, 0.6, 0.2, 'mast']] },
  { x: [-7.4, 0.6], half: 0.9, cut: 0.4, foot: 4.1, up: [[4.8, 0.2, 0.2, 0.2, 'dark']] },
];
