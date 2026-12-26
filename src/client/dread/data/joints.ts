// The Dreadnought's joints: where each is as it stands (every turn the identity is its neutral standing
// pose), what carries it, and how far it turns, in degrees. Metres from between its feet, y up, it
// faces -z; `_R` is its own right (x over 0), as on a man.
import type { Vec3 } from '../../mesh';

/** Its joints, a parent always before its own. */
export const JOINT = {
  PELVIS: 0,
  HULL: 1,
  HEAD: 2,
  HIP_R: 3,
  KNEE_R: 4,
  ANKLE_R: 5,
  HIP_L: 6,
  KNEE_L: 7,
  ANKLE_L: 8,
  SHOULDER_R: 9,
  ELBOW_R: 10,
  SPIN: 11,
  SHOULDER_L: 12,
  ELBOW_L: 13,
  WRIST: 14,
  FINGER_A: 15,
  TIP_A: 16,
  FINGER_B: 17,
  TIP_B: 18,
  FINGER_C: 19,
  TIP_C: 20,
  RACK_R: 21,
  DOOR_R: 22,
  RACK_L: 23,
  DOOR_L: 24,
  VENT_R: 25,
  VENT_L: 26,
} as const;

/** A turn's bounds, degrees, about x (positive: what hangs swings ahead), y (positive: to its left) and z. */
export interface Range {
  x?: readonly [number, number];
  y?: readonly [number, number];
  z?: readonly [number, number];
  /** Of a hinge: about HINGE's axis alone, positive closes a finger and opens a door or a vent. */
  hinge?: readonly [number, number];
}
const FREE = [-Infinity, Infinity] as const;

/** The way the fist's forearm goes, and its three fingers round it: degrees from ahead, seen down the arm. */
export const REACH: Vec3 = [0, -0.884, -0.468];
export const FINGERS = [0, 120, 240] as const;
/** A finger's root and its middle joint: metres out of the fist's axis, and along it from the wrist. */
export const [ROOT, BEND] = [
  [0.23, 0.24],
  [0.37, 0.5],
] as const;

/** Its place in the fist: `r` out of its axis, `l` along it, `deg` round it. */
export const inFist = ([r, l]: readonly [number, number], deg: number): Vec3 => {
  const a = (deg * Math.PI) / 180;
  // Ahead and up of the forearm, then to its left (-x).
  const up: Vec3 = [0, 0.468, -0.884];
  return [
    WRIST[0] - r * Math.sin(a),
    WRIST[1] + REACH[1] * l + up[1] * r * Math.cos(a),
    WRIST[2] + REACH[2] * l + up[2] * r * Math.cos(a),
  ];
};
const WRIST: Vec3 = [-1.33, 1.42, -0.22];
const finger = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  // The way round the fist: turned about it, a finger goes in to the middle.
  return [-Math.cos(a), -0.468 * Math.sin(a), 0.884 * Math.sin(a)] as Vec3;
};

const j = (name: string, parent: number, at: Vec3, range: Range, hinge?: Vec3) => ({
  ...{ name, parent, at, range, hinge },
});
const [HIP, KNEE, ANKLE, SHOULDER, RACK, DOOR, VENT]: Vec3[] = [
  [0.5, 1.58, 0.02],
  [0.62, 1.08, 0.42],
  [0.62, 0.34, -0.02],
  [1.1, 2.84, 0.05],
  [0.72, 3.34, 0.12],
  [0.72, 3.98, -0.4],
  [0.62, 3.06, 0.72],
];
const left = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
const leg = {
  hip: { x: [-55, 60], y: [-15, 15], z: [-12, 12] },
  knee: { x: [-30, 80] },
  ankle: { x: [-40, 45], z: [-15, 15] },
} as const;
const shoulder = { x: [-50, 110], y: [-20, 20] } as const;

export const JOINTS = [
  j('pelvis', -1, [0, 1.62, 0.05], { x: [-15, 15], z: [-8, 8] }),
  // Its turret ring: the turning laser spins the whole hull on its legs.
  j('hull', 0, [0, 1.88, 0.05], { x: [-15, 12], y: FREE, z: [-6, 6] }),
  j('head', 1, [0, 3.2, -0.42], { x: [-12, 14], y: [-55, 55] }),
  j('hip R', 0, HIP, leg.hip),
  j('knee R', 3, KNEE, leg.knee),
  j('ankle R', 4, ANKLE, leg.ankle),
  j('hip L', 0, left(HIP), leg.hip),
  j('knee L', 6, left(KNEE), leg.knee),
  j('ankle L', 7, left(ANKLE), leg.ankle),
  j('shoulder R', 1, SHOULDER, { ...shoulder, z: [0, 65] }),
  j('elbow R', 9, [1.33, 2.12, 0.14], { x: [-60, 50], y: [-15, 15] }),
  j('spin', 10, [1.36, 1.93, -0.5], { z: FREE }),
  j('shoulder L', 1, left(SHOULDER), { ...shoulder, z: [-65, 0] }),
  j('elbow L', 12, [-1.33, 2.12, 0.14], { x: [-25, 95], y: [-15, 15] }),
  // The fist turns whole about the forearm.
  j('wrist', 13, WRIST, { x: [-30, 30], hinge: FREE }, REACH),
  ...FINGERS.flatMap((deg, i) => [
    j(`finger ${'ABC'[i]}`, 14, inFist(ROOT, deg), { hinge: [-35, 40] }, finger(deg)),
    j(`tip ${'ABC'[i]}`, 15 + 2 * i, inFist(BEND, deg), { hinge: [-30, 50] }, finger(deg)),
  ]),
  j('rack R', 1, RACK, { x: [-10, 50] }),
  j('door R', 21, DOOR, { hinge: [0, 115] }, [1, 0, 0]),
  j('rack L', 1, left(RACK), { x: [-10, 50] }),
  j('door L', 23, left(DOOR), { hinge: [0, 115] }, [1, 0, 0]),
  j('vent R', 1, VENT, { hinge: [0, 75] }, [-1, 0, 0]),
  j('vent L', 1, left(VENT), { hinge: [0, 75] }, [-1, 0, 0]),
];

/** How far the vents stand when they are open and nothing poses it, degrees. */
export const VENTING = 62;

const J = JOINT;
/** Named points: the joint each rides on, and its place as it stands. */
export const POINTS = {
  /** The mouth of the gun, on its axis; a barrel's own mouth is BARREL_R off it. */
  muzzle: { on: J.SPIN, at: [1.36, 1.93, -1.56] },
  /** The turning laser's lens under the prow, and the second beam's under the reactor: the hull lowered 0.7 m puts it at its 1.25 m. */
  lens: { on: J.HULL, at: [0, 1.95, -0.83] },
  lensBack: { on: J.HULL, at: [0, 1.95, 0.83] },
  /** The reactor's middle, behind and (bare) in the chest. */
  reactor: { on: J.HULL, at: [0, 2.62, 0.9] },
  chest: { on: J.HULL, at: [0, 2.62, -0.75] },
  eye: { on: J.HEAD, at: [0, 3.3, -0.86] },
  stackR: { on: J.HULL, at: [0.4, 3.72, 0.72] },
  stackL: { on: J.HULL, at: [-0.4, 3.72, 0.72] },
  rackR: { on: J.RACK_R, at: [0.72, 3.7, -0.46] },
  rackL: { on: J.RACK_L, at: [-0.72, 3.7, -0.46] },
  palm: { on: J.WRIST, at: inFist([0, 0.55], 0) },
  footR: { on: J.ANKLE_R, at: [0.62, 0, -0.1] },
  footL: { on: J.ANKLE_L, at: [-0.62, 0, -0.1] },
} as const satisfies Record<string, { on: number; at: Vec3 }>;
export type Point = keyof typeof POINTS;

/** Metres a barrel's mouth is off the gun's axis; the first is straight up. */
export const BARREL_R = 0.15;

/**
 * The rams between two parts, drawn as a sleeve and a rod that slide as the joints turn: each end on its
 * joint, as it stands; the sleeve's half width. The right side's; `both` has its twin on the left.
 */
export const RAMS: readonly {
  a: number;
  from: Vec3;
  b: number;
  to: Vec3;
  r: number;
  both?: boolean;
}[] = [
  // Before the knee, one each side of the shin's plate; behind the ankle.
  {
    a: J.HIP_R,
    from: [0.42, 1.42, -0.12],
    b: J.KNEE_R,
    to: [0.46, 0.62, -0.06],
    r: 0.055,
    both: true,
  },
  {
    a: J.HIP_R,
    from: [0.8, 1.42, -0.12],
    b: J.KNEE_R,
    to: [0.8, 0.62, -0.06],
    r: 0.055,
    both: true,
  },
  {
    a: J.KNEE_R,
    from: [0.62, 0.92, 0.5],
    b: J.ANKLE_R,
    to: [0.62, 0.27, 0.3],
    r: 0.06,
    both: true,
  },
  { a: J.SHOULDER_R, from: [1.22, 2.5, -0.16], b: J.ELBOW_R, to: [1.3, 2.06, -0.24], r: 0.05 },
  { a: J.SHOULDER_L, from: [-1.18, 2.6, -0.16], b: J.ELBOW_L, to: [-1.3, 1.92, -0.26], r: 0.06 },
];
