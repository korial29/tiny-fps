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
 * The blade, ahead of the middle of the fist: a sabre's, one edge, fine (the user, 2026-12-31: "a more modern sword with a single
 * cutting edge like a sabre, the blade finer and slightly longer; the hilt and guard more futuristic"; a gladius before, 0.55 m by
 * 0.07). Where it leaves the guard, how long it is, half as wide and as thick, how far its point is swept back.
 */
export const BLADE = {
  base: 0.07,
  long: 0.64,
  wide: 0.0185,
  thick: 0.0046,
  /** Half as thick as this at least, a metre of distance, or edge on it broke into dots; and never over the second. */
  least: [0.0011, 0.012],
  sweep: 0.034,
  /** Its back and its edge along it, as shares [how far along, of WIDE, of WIDE]: nearly even, then cut on a slant to the back. */
  line: [
    [0, -1, 1],
    [0.5, -0.97, 0.95],
    [0.86, -0.92, 0.86],
    [0.93, -0.9, 0.2],
    [1, -0.88, -0.88],
  ],
  /** Rows along it, far, near and close: the sweep's curve. */
  rows: [4, 8, 14],
  /** Across a face from its back to its edge: how far, how thick, its colour. White along the edge alone. */
  across: [
    [0, 0.55, LIGHT.edge],
    [0.2, 1, LIGHT.edge],
    [0.26, 1, LIGHT.body],
    [0.56, 0.8, LIGHT.body],
    [0.74, 0.5, LIGHT.core],
    [1, 0, LIGHT.core],
  ],
} as const;

/**
 * Where the hilt lies in the right hand, from the wrist: along the fingers and toward the palm, the middle of what they close
 * round at `curl`, measured on the hand's own mesh; straight across them, not on the katana's slant (the user, 2026-12-31: "mind the alignment of the hand
 * with the grip"). Its grip is as thick as they leave room for.
 */
export const SEAT = { reach: 0.077, palm: 0.027, curl: 0.72 } as const;

/** The grip: rings from the pommel to the guard [ahead, half as thick, half as wide], fine grooves round it. */
export const GRIP = {
  from: -0.05,
  to: 0.047,
  a: 0.0106,
  b: 0.0122,
  grooves: 9,
  deep: 0.0011,
  square: 0.62,
} as const;

/**
 * The hilt's plates, each a convex outline [ahead, toward the edge] half as thick as `half` about `x` to each side, its borders
 * bevelled; in gunmetal, or the paler `plate`. Past the grip's end they are what is seen of it round the fist.
 */
export const PLATES: readonly {
  at: readonly (readonly [number, number])[];
  half: number;
  bevel: number;
  /** One on each side, this far out. */
  x?: number;
  plate?: boolean;
  /** Not drawn far off. */
  near?: boolean;
}[] = [
  // The guard: an emitter's block, raked forward to the edge.
  {
    at: [
      [0.045, -0.022],
      [0.045, 0.026],
      [0.058, 0.038],
      [0.07, 0.027],
      [0.073, -0.014],
      [0.064, -0.027],
    ],
    half: 0.0135,
    bevel: 0.003,
  },
  // A bow before the fingers, open at its foot: a sabre's, in two straight runs.
  {
    at: [
      [0.047, 0.026],
      [0.06, 0.034],
      [0.047, 0.064],
      [0.035, 0.054],
    ],
    half: 0.0055,
    bevel: 0.0018,
    plate: true,
  },
  {
    at: [
      [0.047, 0.064],
      [0.035, 0.0535],
      [-0.024, 0.057],
      [-0.034, 0.0635],
      [-0.018, 0.0665],
    ],
    half: 0.0055,
    bevel: 0.0018,
    plate: true,
  },
  // A short spur behind the thumb.
  {
    at: [
      [0.053, -0.022],
      [0.069, -0.02],
      [0.082, -0.039],
      [0.075, -0.042],
    ],
    half: 0.006,
    bevel: 0.0018,
    plate: true,
  },
  // The two rails that hold the blade's back as it leaves.
  {
    at: [
      [0.066, -0.021],
      [0.066, 0.012],
      [0.082, 0.007],
      [0.12, -0.012],
      [0.12, -0.0205],
    ],
    half: 0.002,
    bevel: 0.0008,
    x: 0.0072,
    plate: true,
  },
  // The pommel: a slanted cap.
  {
    at: [
      [-0.048, -0.0145],
      [-0.048, 0.0155],
      [-0.06, 0.0195],
      [-0.076, 0.004],
      [-0.07, -0.0175],
      [-0.058, -0.0195],
    ],
    half: 0.0122,
    bevel: 0.003,
  },
  {
    at: [
      [-0.055, -0.006],
      [-0.055, 0.0085],
      [-0.066, 0.004],
      [-0.066, -0.006],
    ],
    half: 0.0132,
    bevel: 0.0008,
    plate: true,
    near: true,
  },
];

/** The strips of light let into the guard's faces and the bow, lit once the blade is out: outlines as PLATES', and half as thick. */
export const STRIPS: readonly { at: readonly (readonly [number, number])[]; half: number }[] = [
  {
    at: [
      [0.0525, -0.014],
      [0.0525, 0.018],
      [0.0565, 0.022],
      [0.0565, -0.014],
    ],
    half: 0.0138,
  },
  {
    at: [
      [0.028, 0.0582],
      [0.028, 0.0604],
      [-0.012, 0.0622],
      [-0.012, 0.06],
    ],
    half: 0.0058,
  },
];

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
    middle: [0.015, 0.7],
    rim: [0.16, 2],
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
