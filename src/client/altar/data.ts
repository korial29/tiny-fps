// The numbers of Kazehime's nave as it is drawn (docs/KAZEHIME.md, "The nave"): what stands on the places of
// shared/altar/data.ts and round them. Metres, linear RGB, Seraphfall's frame.
type Vec3 = [number, number, number];

/** The Hyoko's red lacquer, its worn edges, the black of their posts' feet and of their gates' roofs, paper, straw rope, gilt, the light in their lanterns. */
export const LACQUER = [0.86, 0.115, 0.055];
export const INK = [0.045, 0.045, 0.06];
export const PAPER = [0.9, 0.87, 0.78];
export const ROPE = [0.66, 0.55, 0.36];
export const GOLD = [0.8, 0.56, 0.17];
export const LIGHT = [1.35, 0.78, 0.3];
/** The seals on the charms. */
export const SEAL = [0.55, 0.05, 0.04];
/** Their banners' cloth, the defenders' (seraph/crest/data.ts CREST_CLOTHS), and the share of its colours a banner glows at. */
export const CLOTH = [0.05, 0.12, 0.5];
export const CLOTH_LAMP = 0.7;
/** The lanterns' granite. */
export const GRANITE = [0.42, 0.42, 0.42];

/** The floor's flags: their length and width, how far one strays in tone from the next, the joint's width and tone; the nave's limestone, and the slate of the way from the gate to the altar. */
export const FLAGS = { long: 2.6, wide: 1.75, stray: 0.13, joint: 0.045, dark: 0.55 } as const;
export const LIMESTONE = [0.47, 0.45, 0.42];
export const SLATE = [0.25, 0.27, 0.31];
/** Half the way's width, and its kerbs'. */
export const WAY = { half: 2.6, kerb: 0.22 } as const;
/** How far over the floor each layer of what is inlaid in it lies. */
export const LIFT = 0.016;

/** The altar, flush with the floor: a disc of slate, its rings (radius, width), and the wind's three arms carved in it: how far they turn, how wide. */
export const ALTAR = {
  ...{
    r: 4.4,
    sides: 64,
    rings: [
      [4.4, 0.24],
      [3.75, 0.08],
      [1.15, 0.12],
    ],
  },
  ...{ arms: 3, from: 1.5, to: 3.5, turn: 2.3, wide: 0.42 },
} as const;
export const PALE = [0.62, 0.68, 0.74];
/** The marks round each shrine: a ring's radius and width. */
export const SITE = { r: 1.35, wide: 0.1 } as const;

/** Under the floor: courses that step in to the seraph's back: how far down each ends and how far in it stands. */
export const ROOTS: readonly (readonly [down: number, inset: number])[] = [
  [0.45, -0.25],
  [1.2, 0.1],
  [2.6, 1.2],
  [4.6, 3.6],
];

/** The balustrade: its posts' pitch and half width, how far in the wall's thickness it stands, its handrail, its balusters' pitch; the share of its bays broken away. */
export const RAIL = {
  ...{ pitch: 2.35, half: 0.24, off: 0.42, post: 1.32, high: [0.82, 1.08], base: 0.2 },
  ...{ pale: 0.42, broken: 0.3 },
} as const;
/** The ropes over it: the red poles' pitch, height and radius, the ropes' heights on them, their sag, radius and the charms' pitch. */
export const LINE = {
  ...{ pitch: 5.6, high: 4.3, r: 0.13, ropes: [2.15, 3.95] },
  ...{ sag: 0.38, rope: 0.09, charm: 0.72 },
} as const;

/** The great gate behind her, which frames the skull and the halo as red comes in (its beams pass between the halo's two ends there, z 88.9 and 111); red's, in the west arch: middle of its foot, span, height. */
export const GATES: readonly (readonly [at: Vec3, span: number, high: number])[] = [
  [[57, 24.4, 100], 16, 17.5],
  [[11.1, 25, 100], 6, 6.4],
];

/** The banners: the middle of each cloth's top on the walls' inner faces, its yaw as a player's, width and height. */
export const BANNERS: readonly (readonly [at: Vec3, yaw: number, width: number, height: number])[] =
  [
    [[53.8, 30.3, 90], Math.PI / 2, 2, 4],
    [[53.8, 30.3, 110], Math.PI / 2, 2, 4],
    [[12.2, 31.2, 88], -Math.PI / 2, 2.1, 4.4],
    [[12.2, 31.2, 112], -Math.PI / 2, 2.1, 4.4],
  ];

/** Stone lanterns: on the balustrades' outer half and on the walls' ends: x, foot, z, size. */
export const LANTERNS: readonly (readonly [number, number, number, number])[] = [
  ...[91.9, 108.1].map((z): [number, number, number, number] => [55.1, 25, z, 1.2]),
  ...[21, 28.8].map((x): [number, number, number, number] => [x, 25, 78.4, 1.1]),
  ...[40.6, 46].map((x): [number, number, number, number] => [x, 25, 78.4, 1.1]),
  ...[26.2, 33.5, 40.8].map((x): [number, number, number, number] => [x, 25, 121.6, 1.1]),
];

/** The maples on spurs of rock against the nave's sides: foot, height. */
export const MAPLES: readonly (readonly [at: Vec3, high: number])[] = [
  [[43, 24.6, 73.6], 9.5],
  [[30.5, 24.6, 126.6], 11],
  [[8, 24.4, 126.5], 8.5],
];
export const LEAF: readonly (readonly number[])[] = [
  [0.62, 0.085, 0.035],
  [0.74, 0.19, 0.04],
  [0.48, 0.045, 0.035],
  [0.8, 0.33, 0.07],
];
export const BARK = [0.16, 0.12, 0.1];
/** Fallen leaves: along the walls' feet, and over the open floor. */
export const FALLEN = { edge: 620, open: 260, size: [0.07, 0.15] } as const;

/** What drifts round the nave: middle of its top, radius, and what stands on it. */
export const ISLES: readonly (readonly [
  at: Vec3,
  r: number,
  on: 'gate' | 'pillars' | 'wall' | 'maple',
])[] = [
  [[84, 33, 62], 6.5, 'gate'],
  [[22, 31, 44], 7, 'pillars'],
  [[52, 39, 34], 5, 'maple'],
  [[-14, 30, 72], 5.5, 'wall'],
  [[-24, 35, 112], 7, 'gate'],
  [[16, 34, 158], 6.5, 'maple'],
  [[46, 30, 168], 7.5, 'gate'],
  [[82, 37, 140], 6, 'pillars'],
  [[108, 44, 104], 7, 'wall'],
];
