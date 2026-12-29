// The guards' helmet and what is on the chest and the belt (data/look.ts for the axes).

/**
 * The helmet, by height: [y, half across, ahead, behind]; `keel` how far the visor's middle juts out
 * at each of those heights. The slit rises by `rise` from the nose to its ends; the gold round it `frame` wide, over it `brow`.
 */
export const HELM = {
  shape: [
    [1.518, 0.092, 0.108, 0.108],
    [1.545, 0.099, 0.116, 0.112],
    [1.585, 0.107, 0.124, 0.118],
    [1.63, 0.113, 0.128, 0.123],
    [1.665, 0.116, 0.128, 0.127],
    [1.7, 0.117, 0.125, 0.129],
    [1.74, 0.114, 0.118, 0.126],
    [1.78, 0.103, 0.104, 0.114],
    [1.812, 0.083, 0.083, 0.093],
    [1.836, 0.053, 0.053, 0.06],
    [1.848, 0.002, 0.002, 0.002],
  ],
  keel: [0.016, 0.024, 0.031, 0.032, 0.028, 0.018, 0.008, 0, 0, 0, 0],
  rim: 0.015,
  slit: [1.666, 1.685],
  rise: 0.016,
  frame: 0.008,
  brow: 0.016,
  /** Half the nose's gold strip, the slit's end, the visor's (degrees); how proud of the shell the visor stands. */
  nose: 5,
  end: [59, 66],
  proud: 0.007,
  sunk: 0.012,
  /** The breaths under the slit: each one's edges (degrees), and their heights. */
  breaths: [
    [14.4, 19.6],
    [25.4, 30.6],
    [36.4, 41.6],
  ],
  breath: [1.576, 1.642],
  /** The crest: from the brow over the top to the nape's height. */
  crest: { from: 1.715, to: 1.6 },
  /** The visor's pivots: height, ahead, radius, how far out. */
  pivot: { y: 1.69, z: 0.004, r: 0.018, up: 0.122 },
};

/** The scarf: three slack rolls round his neck, by [y, radius of its round, radius of its roll, how much lower ahead]. */
export const SCARF = {
  rolls: [
    [1.525, 0.098, 0.024, 0.012],
    [1.497, 0.116, 0.029, 0.034],
    [1.468, 0.123, 0.023, 0.055],
  ],
  z: 0.006,
  /** How much further it goes ahead. */
  ahead: 0.028,
};

/** The breastplate, by height: [y, half across, ahead]; how far round it goes; its ridge. The plain plate under it goes all round him, `under` further in. */
export const CUIRASS = {
  shape: [
    [1.478, 0.115, 0.15],
    [1.44, 0.15, 0.186],
    [1.39, 0.168, 0.21],
    [1.34, 0.172, 0.214],
    [1.28, 0.166, 0.2],
    [1.22, 0.16, 0.182],
    [1.16, 0.157, 0.17],
    [1.085, 0.162, 0.166],
  ],
  turn: 78,
  square: 0.72,
  keel: 0.008,
  up: 0.008,
  under: -0.006,
  /** The plate under it goes down to the first, on the chest; the band round the waist from the second to the third, on the spine. */
  waist: [1.19, 1.235, 1.075],
  /** Its foot: an arch, this high in the middle and at the flanks, over so many degrees. */
  arch: [1.262, 1.17, 52],
  /** Its gold: at its top and foot (metres), its ends (degrees). */
  rim: [0.016, 5],
  /** How much less deep the back is. */
  back: 0.8,
};
/** The emblem on it: a lily's spike between two scrolls, each a gold wire's places [across, height, half its width]. */
export const EMBLEM = {
  y: 1.325,
  up: 0.007,
  scroll: [
    [0.004, 1.272, 0.004],
    [0.018, 1.302, 0.009],
    [0.04, 1.325, 0.0105],
    [0.062, 1.35, 0.01],
    [0.085, 1.352, 0.0085],
    [0.096, 1.333, 0.0075],
    [0.086, 1.316, 0.006],
    [0.074, 1.322, 0.003],
  ],
  lily: [
    [0, 1.258, 0.002],
    [0, 1.285, 0.013],
    [0, 1.32, 0.009],
    [0, 1.35, 0.014],
    [0, 1.396, 0.001],
  ],
};
/** The chief's ribs on the plate under it: from [turn, height] to. */
export const RIB = { from: [24, 1.235], to: [17, 1.105], w: 0.006 };

/** The clasp of the cape by each shoulder: its place, radius, and the way it looks. */
export const CLASP = { at: [0.148, 1.42, -0.17], r: 0.041, look: [0.35, 0.1, -1] };

/** The belt, and its six-sided buckle: how far ahead, half across and tall. */
export const BELT = {
  y: [1.045, 1.1],
  r: [0.18, 0.168],
  z: -0.006,
  buckle: { y: 1.07, z: -0.2, half: [0.056, 0.07] },
};
