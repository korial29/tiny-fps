// The marine's gladius of light and the shield of light his left bracelet throws, as numbers (the user, 2026-12-31: "a blue
// 'laser' sword and a laser shield that deploys from his left arm's bracelet; the shield grows as it deploys, like a laser circle
// around the arm; the sword looks like a laser gladius that deploys"). Metres, linear colours; what glows is over 1 and blooms.

/** Gunmetal, the parts that stand off it, their worn edges, and the rubber of the grip. */
export const METAL = [0.075, 0.08, 0.095];
export const PLATE = [0.15, 0.16, 0.185];
export const WORN = [0.4, 0.42, 0.46];
export const RUBBER = [0.022, 0.023, 0.028];
/** Where light comes out, dark. */
export const LENS = [0.012, 0.03, 0.07];

/** The light: nearly white at its core, then blue, saturated at its edges. */
export const LIGHT = {
  core: [2, 2.6, 3.2],
  body: [0.05, 0.45, 2.9],
  edge: [0.01, 0.15, 2.2],
  /** The inner circles and what joins them; the bracelet's ring, lit even without the shield. */
  dim: [0.015, 0.2, 1.7],
  ring: [0.08, 0.62, 2.6],
};

/**
 * The sword, ahead of the middle of the fist: where the blade leaves the guard, how long it is and half as wide and as thick;
 * half its width along it, as shares [how far along, of WIDE]: a faint waist, then a long point.
 */
export const BLADE = {
  base: 0.076,
  long: 0.55,
  wide: 0.035,
  thick: 0.0075,
  line: [
    [0, 0.95],
    [0.12, 0.92],
    [0.3, 0.87],
    [0.45, 0.89],
    [0.6, 0.97],
    [0.68, 1],
    [0.74, 0.93],
    [0.87, 0.5],
    [1, 0],
  ],
  /** Across a face from its ridge to its edge: how far, and its colour. */
  across: [
    [0, LIGHT.core],
    [0.13, LIGHT.core],
    [0.32, LIGHT.body],
    [0.8, LIGHT.edge],
    [1, LIGHT.body],
  ],
} as const;

/** The hilt's turned parts, each a run of rings [ahead, half as thick, half as wide, how square (1 round)], smooth along itself. */
export const HILT = {
  /** The grip for one hand: its ribs, from its foot to the guard, how deep the grooves between them. */
  grip: { from: -0.054, to: 0.048, ribs: 7, a: 0.0122, b: 0.0148, full: 0.1, groove: 0.0024 },
  /** The guard: a short, wide block of bevelled steel, the collar the blade leaves by, the mouth in it. */
  guard: [
    [0.045, 0.014, 0.039],
    [0.049, 0.02, 0.0475],
    [0.063, 0.021, 0.0485],
    [0.068, 0.0165, 0.043],
  ],
  collar: [
    [0.066, 0.0125, 0.04],
    [0.075, 0.0115, 0.0385],
    [0.0765, 0.0095, 0.0365],
  ],
  square: 0.5,
  mouth: [0.0775, 0.006, 0.034],
  /** The band round the guard's middle, and the plates on its two faces. */
  band: [0.0535, 0.0595, 0.0012],
  /** The pommel, a flattened ball as a gladius has, between two rings. */
  pommel: [
    [-0.053, 0.0135, 0.0155],
    [-0.057, 0.0165, 0.0185],
    [-0.0605, 0.0165, 0.0185],
    [-0.0625, 0.0135, 0.0155],
  ],
  ball: { at: -0.079, a: 0.019, b: 0.0245, l: 0.0185 },
  button: [
    [-0.095, 0.009, 0.009],
    [-0.1, 0.009, 0.009],
    [-0.1015, 0.007, 0.007],
  ],
} as const;

/**
 * The bracelet, on the left forearm's line, metres up it from the wrist: where it lies, and its inside's half sizes, over the
 * suit's forearm plate (armor/regions/arm.ts CAST) or over a sleeve; how square it is, and how thick.
 */
export const BRACELET = {
  y: [0.066, 0.122],
  plate: [0.0525, 0.0555],
  sleeve: [0.0472, 0.0494],
  square: 0.72,
  thick: 0.0065,
  bevel: 0.003,
  /** The clamps before and behind, half as high and how far they stand out. */
  clamp: { half: 0.02, wide: 0.45, out: 0.005, bevel: 0.0025, square: 0.35 },
  /** The three lit marks on each clamp, which he sees himself: half their sizes, how far apart. */
  mark: { half: [0.0065, 0.0013], apart: 0.0075 },
};
/** The emitter on its outside, from the band's face out: a turned dial [radius, out], its ring of light, its lens. */
export const EMITTER = {
  body: [
    [0.034, -0.012],
    [0.034, 0.005],
    [0.031, 0.009],
    [0.0275, 0.009],
  ],
  ring: [
    [0.0275, 0.0088],
    [0.0262, 0.0108],
    [0.0222, 0.0108],
    [0.021, 0.0088],
  ],
  cap: [
    [0.021, 0.0085],
    [0.0195, 0.0125],
    [0.012, 0.0145],
  ],
  lens: [
    [0.012, 0.0145],
    [0.008, 0.0165],
    [0, 0.0175],
  ],
  /** The four claws that hold the ring: how wide, from and to which radius, how high. */
  claw: { wide: 0.0045, from: 0.018, to: 0.0365, out: 0.0128 },
  high: 0.0175,
};

/**
 * The shield: a disc of this radius, `off` the emitter's lens, leaning back a little to its rim (`dish`). Its rim is a bright cord
 * between two bands of blue; the inner circles, each [share of the radius, half its width, how much of the deploying it waits for], the last seen close alone;
 * the ties between the two outer ones, and the least share of what is behind that its fill hides.
 */
export const SHIELD = {
  // A buckler, small and dense, raised to parry (the user, 2026-12-31: "plus opaque et moins grand", "un mini bouclier").
  r: 0.21,
  off: 0.006,
  dish: 0.022,
  from: 0.02,
  cord: 0.0042,
  band: 0.012,
  circles: [[0.64, 0.0028, 0.18]],
  ties: { n: 8, half: 0.0018, from: 0.64, to: 0.94 },
  /**
   * The fill, a panel between each two ties, `gap` metres apart: its red and blue at the middle and at the rim, how much it hides.
   * Over 0.2 the pixel mode draws it whole (SMOKE_BODY, render/pixel/data.ts), so a window is left round the bracelet, `from` this
   * share of the radius; to the wearer's own eyes the panels start at the circle, and he sees the foe through the middle.
   */
  fill: {
    middle: [0.09, 0.8],
    rim: [0.5, 1.9],
    hides: 0.6,
    gap: 0.005,
    from: 0.38,
  },
  /** What a line's half width is at least, a metre of distance, or it broke into dots far off; and never over this. */
  least: [0.0009, 0.009],
  /** Sides round, far, near and close; and round the cord. */
  sides: [24, 48, 72],
  round: [3, 4, 6],
} as const;
