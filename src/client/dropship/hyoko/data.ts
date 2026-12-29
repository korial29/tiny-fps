// The Hyoko's ship in numbers: the twin blades the user chose on a blockout (2026-12-29, ticket #1221;
// ~/dev/tiny-fps-refs/evac-ships/hyoko.py twin()): white armour shells on a dark core with cyan light in the joints, a
// mask for a nose, blunt ("no spike in front"), two long blades that carry the four rotors in trunnions. A machine, not
// a house: no roof, timber nor paper. Rotors, ramp and bay are the Terrans' (shared/tactics/dropship/data.ts). Metres;
// x right, y up, the nose toward -z.
import type { Joints, Temper } from '../legs';

/** Its coats: the shells, colder than the Terrans' grey, and a shade under; the core, the frames on it; black; steel. */
export const SNOW = [0.58, 0.69, 0.85];
export const FROST = [0.37, 0.45, 0.58];
export const INK = [0.038, 0.048, 0.088];
export const SLATE = [0.09, 0.11, 0.175];
export const BLACK = [0.018, 0.022, 0.036];
export const STEEL = [0.5, 0.55, 0.62];
/** Its vermilion where no team paints it. */
export const VERMILION = [0.68, 0.085, 0.035];
export const CYAN = [0.22, 1.45, 1.8];
export const CYAN_DEEP = [0.09, 0.75, 1];
export const LAMP = [1.35, 1.6, 1.8];
/** How knocked about its shells are: hardly. */
export const WEAR = 0.22;

/** The hull's stations (../stations.ts): the belly's edge, the beam, the shoulder, the roof's edge. */
export const HULL: readonly (readonly number[])[] = [
  [4.5, 1.25, 1.0, 1.65, 1.5, 1.55, 2.65, 0.9, 3.3],
  [-2.45, 1.25, 1.0, 1.65, 1.5, 1.55, 2.65, 0.9, 3.3],
  [-3.9, 1.1, 1.0, 1.45, 1.45, 1.22, 2.52, 0.62, 3.14],
  [-5.45, 0.8, 1.12, 1.08, 1.5, 0.88, 2.12, 0.42, 2.62],
  [-6.2, 0.6, 1.2, 0.86, 1.5, 0.72, 2.0, 0.34, 2.32],
];

type Range = readonly [number, number];
export interface ShellAt {
  k: number;
  i: number;
  u: Range;
  w: Range;
  t: number;
  coat: 'snow' | 'frost' | 'slate' | 'glass' | 'paint';
}
/** The four segments of the shells along the hull; the cyan joints between them, and half as wide as they are. */
export const SEGMENTS: readonly Range[] = [
  [0.01, 0.22],
  [0.27, 0.48],
  [0.53, 0.74],
  [0.79, 0.99],
];
export const JOINT = { at: [0.245, 0.505, 0.765], half: 0.014, t: 0.05 } as const;
/** The shells: on which stretch of the hull and which of its faces (3 the roof), where on it, how thick. */
export const SHELLS: readonly ShellAt[] = [
  ...SEGMENTS.flatMap((u): ShellAt[] => [
    { k: 0, i: 1, u, w: [0.27, 1], t: 0.13, coat: 'snow' },
    { k: 0, i: 2, u, w: [0.01, 0.98], t: 0.13, coat: 'snow' },
    { k: 0, i: 3, u, w: [0.01, 0.99], t: 0.11, coat: 'frost' },
    { k: 0, i: 1, u, w: [0.02, 0.2], t: 0.06, coat: 'slate' },
  ]),
  // The mask: its white cheeks, one black visor (matte: a pane mirrors the ground from above), a vermilion stroke.
  { k: 1, i: 2, u: [0.02, 0.96], w: [0.02, 0.98], t: 0.13, coat: 'snow' },
  { k: 1, i: 1, u: [0.02, 0.96], w: [0.29, 1], t: 0.13, coat: 'snow' },
  { k: 1, i: 1, u: [0.02, 0.96], w: [0.02, 0.22], t: 0.06, coat: 'slate' },
  { k: 1, i: 3, u: [0.02, 0.84], w: [0.01, 0.99], t: 0.12, coat: 'snow' },
  { k: 1, i: 3, u: [-0.01, 0.87], w: [0.36, 0.64], t: 0.155, coat: 'paint' },
  { k: 2, i: 3, u: [-0.1, 0.8], w: [-0.02, 1.02], t: 0.05, coat: 'glass' },
  { k: 2, i: 2, u: [-0.02, 0.8], w: [0.36, 0.99], t: 0.06, coat: 'glass' },
  { k: 2, i: 2, u: [0.02, 0.97], w: [0.02, 0.3], t: 0.13, coat: 'snow' },
  { k: 2, i: 2, u: [0.83, 0.97], w: [0.34, 0.98], t: 0.13, coat: 'snow' },
  { k: 2, i: 1, u: [0.02, 0.97], w: [0.24, 1], t: 0.13, coat: 'snow' },
  { k: 2, i: 3, u: [0.84, 0.99], w: [0.02, 0.98], t: 0.1, coat: 'paint' },
  { k: 3, i: 1, u: [0.03, 0.97], w: [0.2, 1], t: 0.11, coat: 'snow' },
  { k: 3, i: 2, u: [0.03, 0.97], w: [0.04, 0.96], t: 0.1, coat: 'snow' },
  { k: 3, i: 3, u: [0.03, 0.97], w: [0.03, 0.97], t: 0.09, coat: 'paint' },
];

/** The spine: two steps, half as wide, their outlines (z, y); its light's height. It gives the ship its height. */
export const SPINE = {
  low: {
    x: 0.42,
    at: [
      [4.2, 3.3],
      [-1.85, 3.3],
      [-1.1, 3.66],
      [4.2, 3.66],
    ],
  },
  high: {
    x: 0.27,
    at: [
      [3.85, 3.64],
      [-0.75, 3.64],
      [0.05, 3.95],
      [3.45, 3.95],
    ],
  },
  stripe: { x: 0.19, z: [0.12, 3.38] },
} as const;
/** The thrusters each side of it, over the portal. */
export const THRUST = { x: 0.74, y: 3.62, r: 0.235, z: [2.75, 4.575] } as const;

/**
 * The side blades, by their stations [z, foot, top]: square just past the front rotors, swept up behind; from x to x.
 * The rotors turn between them and the hull, clear of both whatever they tilt to: a pod is `reach` wide a side.
 */
export const WING = {
  x: [4.24, 4.36],
  at: [
    [-5.05, 2.42, 2.74],
    [-4.6, 2.37, 2.79],
    [-2.1, 2.5, 2.9],
    [2.1, 2.56, 2.95],
    [4.6, 2.72, 3.12],
    [5.72, 3.16, 3.5],
  ],
  shell: [-2.02, 2.02],
  /** The beams that hold it, between the rotors and clear of all they sweep: their z. */
  beams: [-1.6, 1.7],
} as const;
export const TRUNNION = { r: 0.17, hull: 1.965, wing: 4.235 } as const;

/** The pod: its ring [radius, height] out and over, its light, its shells, its hub. */
export const POD = {
  inner: 0.87,
  reach: 1.11,
  wall: [
    [0.87, -0.26],
    [1.0, -0.26],
    [1.07, -0.12],
    [1.07, 0.15],
    [0.985, 0.225],
  ],
  light: [
    [0.985, 0.225],
    [0.925, 0.25],
  ],
  lip: [
    [0.925, 0.25],
    [0.87, 0.21],
  ],
  shell: { n: 4, half: 0.36, h: [-0.12, 0.13], r: 1.045 },
  hub: { r: [0.1, 0.17, 0.15], h: [-0.42, -0.24, 0.0] },
} as const;
export const BLADE = { n: 3, r: [0.12, 0.835] } as const;

/** The stern: posts (x, y), how far they stand out; the ram of the ramp (x, z, its heights, its radii). */
export const STERN = {
  post: [1.27, 1.5],
  y: [0.95, 2.52],
  proud: 4.78,
  seat: 4.592,
  cut: [0.95, 2.55],
  ram: { x: 1.62, z: 4.68, y: [1.0, 2.0, 2.66], r: [0.085, 0.045] },
} as const;

/** The legs (../legs.ts): the joints of a right one stood. */
export const JOINTS: Joints = {
  hip: [2.12, 1.96],
  knee: [2.95, 1.46],
  ankle: [2.75, 0.25],
  z: 1.95,
};
/** Its legs' temper: light and quick, late, one corner then the one across, each through its middle in a snap. */
export const TEMPER: Temper = {
  out: {
    from: [0.45, 0.39, 0.32, 0.51],
    long: [0.4, 0.4, 0.42, 0.42],
    lag: [0.05, 0.07],
    hitch: -0.3,
  },
  fold: {
    from: [0.07, 0.22, 0.17, 0],
    long: [0.3, 0.31, 0.29, 0.3],
    lag: [0.04, 0.06],
    hitch: -0.25,
  },
  over: [8, 9.5],
  trail: 0.24,
  hang: [0.045, 0.025, 0.06, 0.035],
};
/** A leg's shapes: half as high at each end and half as wide of its thigh and its shin, its pins, its foot (z, y). */
export const LEG = {
  thigh: { h: [0.15, 0.13], w: [0.25, 0.2] },
  shin: { h: [0.13, 0.095], w: [0.18, 0.12] },
  hip: 0.21,
  knee: { r: 0.195, half: 0.28 },
  foot: {
    x: 0.3,
    at: [
      [-0.64, 0],
      [0.64, 0],
      [0.58, 0.1],
      [0.2, 0.26],
      [-0.2, 0.26],
      [-0.58, 0.1],
    ],
  },
  housing: { x: [1.55, 2.16], h: 0.23, cheek: [0.28, 0.44] },
} as const;

/** Its position lights, on the right: the blades' tails, their fore ends; from afar the first alone. */
export const LIGHTS = [
  [4.3, 3.53, 5.6],
  [4.3, 2.77, -4.9],
] as const;
export const BELLY = { y: [0.95, 1.7], k: 0.72 } as const;
