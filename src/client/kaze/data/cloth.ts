// Kazehime's robes in numbers: how far a cloth tears, its folds, its sleeves, her sash and her ribbons. Metres;
// along a chain, places are counted in its joints.

/** A torn edge: how many shreds across it, how deep the tears run (a share of the cloth's length), its seed. */
export interface Tear {
  n: number;
  deep: number;
  seed: number;
}
/** How much deeper they run in the eye of the cyclone. */
export const RIPPED = 1.75;

/** Along the arm's sleeve (joints: 0 the shoulder, 1 the elbow, 2 the wrist): half its width, half its height. */
export const ARM: readonly (readonly [v: number, wide: number, high: number])[] = [
  [-0.42, 0.075, 0.11],
  [-0.2, 0.1, 0.125],
  [0.1, 0.108, 0.13],
  [0.5, 0.098, 0.118],
  [1, 0.102, 0.122],
  [1.45, 0.112, 0.142],
  [1.86, 0.118, 0.165],
];
/** The sleeve's hanging part: half its width along the forearm, half its thickness. */
export const DRAPE: readonly (readonly [v: number, wide: number, thick: number])[] = [
  [-0.22, 0.135, 0.06],
  [0.3, 0.19, 0.062],
  [1, 0.215, 0.05],
  [2, 0.205, 0.04],
  [3, 0.17, 0.028],
];
/** The sash: its heights, how far it stands off the robe. */
export const SASH = { y: [1.6, 1.885], off: 0.02, cord: 1.745 } as const;
/** The collars, from under to over: how far out each lies, half its width, its height off the robe. */
export const COLLARS = [
  { out: -0.034, wide: 0.026, off: 0.006 },
  { out: -0.002, wide: 0.022, off: 0.011 },
  { out: 0.038, wide: 0.032, off: 0.017 },
] as const;
/** A collar's way on the robe: degrees from ahead, height. */
export const COLLAR_WAY: readonly (readonly [deg: number, y: number])[] = [
  [180, 2.338],
  [128, 2.334],
  [90, 2.318],
  [60, 2.275],
  [28, 2.19],
  [0, 2.085],
  [-24, 1.985],
  [-42, 1.86],
];
/** The ribbons: half their width along them. */
export const BAND: readonly (readonly [v: number, wide: number])[] = [
  [0, 0.045],
  [1, 0.075],
  [2.4, 0.07],
  [4, 0.055],
];
