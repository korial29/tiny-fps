// The numbers of the Dreadnought's yard as it is drawn (docs/DREADNOUGHT.md, "The yard"): what stands on
// the places of shared/yard/data.ts and round them. Metres, Highline's frame; yaws as a player's.
type Vec3 = [number, number, number];

/** Lights, in the unlit layer's colours: work lamps, the amber of the slits and warnings, the red beacons, the flood lamps' lenses. */
export const LIGHTS = {
  work: [0.95, 0.98, 1.05],
  amber: [1.1, 0.52, 0.1],
  red: [1.2, 0.08, 0.06],
  flood: [1.05, 1.03, 0.95],
  pad: [0.2, 0.75, 1.1],
} as const;

/** The Terrans' cloth, and how much of its colours it glows at. */
export const CLOTH = [0.05, 0.12, 0.5];
export const CLOTH_LAMP = 0.75;
/** Their banners: the middle of each cloth's top, its yaw, width and height: on the hangar's towers, then on the south wall. */
export const BANNERS: readonly (readonly [at: Vec3, yaw: number, width: number, height: number])[] =
  [
    [[37.9, 26.4, 100.2], Math.PI, 3.2, 6.6],
    [[56.1, 26.4, 100.2], Math.PI, 3.2, 6.6],
    [[37, 19.9, 139.38], 0, 1.8, 3.4],
    [[57, 19.9, 139.38], 0, 1.8, 3.4],
  ];
/** Their emblem on the hangar's roof, over the bay: its foot and its scale. */
export const EMBLEM = { foot: [47, 28.1, 97.4] as Vec3, scale: 2.3 };

/** The gantry it stood in, in the bay: each frame's x span, their z span, the decks' heights. */
export const GANTRY = {
  ...{
    frames: [
      [41.6, 44],
      [50, 52.4],
    ],
    z: [91.4, 96.6],
    decks: [18, 20.6],
    top: 23,
  },
} as const;

/** The parapets' fences: posts every `pitch`, `high` over the parapet, their heads leaning in, `wires` across them. */
export const FENCE = { pitch: 3.25, high: 2.6, lean: 0.35, wires: [0.7, 1.4, 2.1] } as const;

/** The floodlight masts in the corners: how far in from them, and their height over the deck. */
export const FLOOD = { off: 0.95, high: 12.5 } as const;

/** The tower crane on the Lowline's roof: foot, height of its jib, its way in plan, how far the jib and its tail go, how far out the load hangs, and how low. */
export const CRANE = {
  ...{ foot: [83, 14.5, 97] as Vec3, half: 0.8, bay: 1.9, jib: 41 },
  ...{ way: [-0.9, 0.436] as const, out: 38, tail: 12, hook: 21.5, load: 28 },
} as const;

/** The landing pad on the terrace east of the wall: its middle, radius, the deck's height. */
export const PAD = { at: [85.5, 120] as const, r: 10.5, y: 17.2, thick: 0.45, sides: 16 } as const;

/** Its tracks: each foot's half gauge, its stride, the pad's size; the way it has walked, points (x, z). */
export const TRACKS = { gauge: 0.78, stride: 1.75, size: 0.62, up: 0.014 } as const;
export const WALK: readonly (readonly [number, number])[][] = [
  [
    [47, 100.6],
    [47, 109],
  ],
  // Its round of the yard, older: out by the west covers and back by the east.
  [
    [46, 111.5],
    [36.5, 113],
    [35.8, 125],
    [41.5, 132],
    [51, 131.4],
    [57.8, 122.5],
    [55.5, 112],
    [49, 109],
  ],
];

/** The ring painted round the middle, and where its middle is. */
export const RING = { at: [47.25, 119.75] as const, r: 6.4, wide: 0.28, n: 48 } as const;
