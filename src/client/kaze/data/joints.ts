// Kazehime's joints: where each is as she hangs at rest (every turn the identity is her neutral pose), what
// carries it, and how far it turns, in degrees. Metres from the body's place, y up, she faces -z; `_R` is her
// own right (x over 0). Cloth and hair hang on chains: a joint's turn bends the cloth round it, with no seam.
import { cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { along } from '../../shape/vec';
import { curve } from '../../dread/forge';
import { CIRCLE, FAN, PANELS, PANEL_AT, SKIRT } from './shape';

/** A turn's bounds, degrees, about x (positive: what hangs swings ahead), y (positive: to her left) and z (positive: what hangs swings to her right). */
export interface Range {
  x?: readonly [number, number];
  y?: readonly [number, number];
  z?: readonly [number, number];
  /** Of a hinge: about its axis alone, positive opens a finger. */
  hinge?: readonly [number, number];
}
export interface Joint {
  name: string;
  parent: number;
  at: Vec3;
  range: Range;
  hinge?: Vec3;
}
const FREE = [-Infinity, Infinity] as const;
const both = (d: number): readonly [number, number] => [-d, d];
const left = ([x, y, z]: Vec3): Vec3 => [-x, y, z];

export const JOINTS: Joint[] = [];
const joint = (name: string, parent: number, at: Vec3, range: Range, hinge?: Vec3): number =>
  JOINTS.push({ name, parent, at, range, ...(hinge ? { hinge } : {}) }) - 1;

/** Joints one after the other, and where the last one's cloth ends. */
export interface Chain {
  j: readonly number[];
  pts: readonly Vec3[];
}
/** A chain through `pts`, the last its tip: the first joint turns by `first`, the others by `rest`. */
const chain = (
  name: string,
  parent: number,
  pts: readonly Vec3[],
  first: Range,
  rest: Range,
): Chain => {
  let on = parent;
  const j = pts.slice(0, -1).map((at, i) => {
    on = joint(`${name} ${i}`, on, at, i ? rest : first);
    return on;
  });
  return { j, pts };
};

const PELVIS = joint('pelvis', -1, [0, 1.5, 0], { x: [-40, 40], y: both(30), z: both(25) });
const CHEST = joint('chest', PELVIS, [0, 1.78, 0], { x: [-25, 35], y: both(35), z: both(20) });
const NECK = joint('neck', CHEST, [0, 2.31, 0.03], { x: [-20, 25], y: both(30), z: both(15) });
const HEAD = joint('head', NECK, [0, 2.43, 0.02], { x: [-30, 30], y: both(45), z: both(20) });

const SHOULDER_AT: Vec3 = [0.235, 2.17, 0.02];
const ELBOW_AT: Vec3 = [0.5, 1.82, 0.07];
const WRIST_AT: Vec3 = [0.615, 1.63, -0.27];
/** Her fist's middle, round the fan: the hands are 1.6 m up (boss/kaze/data.ts HANDS). */
export const GRIP: Vec3 = [0.632, 1.6, -0.365];
/** The axis her fingers close round: along the fan. The way of her hand, and the way out of its back. */
export const GRASP = unit([0.56, 0.82, -0.12]);
export const [REACH, OUT] = (() => {
  const w = sub(GRIP, WRIST_AT);
  const f = unit(along(w, GRASP, -dot(w, GRASP)));
  return [f, cross(f, GRASP)];
})();
/** In her fist: `r` off the fan's axis, `deg` from the back of the hand round by the front, `l` along the axis. */
export const inFist = (r: number, deg: number, l = 0): Vec3 => {
  const a = (deg * Math.PI) / 180;
  return along(along(along(GRIP, OUT, r * Math.cos(a)), REACH, r * Math.sin(a)), GRASP, l);
};
/** The knuckles' line, the fingers' middle joints; the fan's pivot, under the little finger. */
export const KNUCKLE = inFist(0.05, 36);
export const MIDDLE = inFist(0.043, 108);
export const PIVOT = along(GRIP, GRASP, -0.058);

const arm = (R: boolean) => {
  const [s, m] = R ? ['R', (p: Vec3) => p] : ['L', left];
  /** The same bounds in the mirror. */
  const z = ([a, b]: readonly [number, number]): readonly [number, number] =>
    R ? [a, b] : [-b, -a];
  const shoulder = joint(`shoulder ${s}`, CHEST, m(SHOULDER_AT), {
    x: [-50, 120],
    y: z([-60, 40]),
    z: z([-35, 95]),
  });
  const elbow = joint(`elbow ${s}`, shoulder, m(ELBOW_AT), {
    x: [-55, 70],
    y: z([-45, 70]),
    z: both(20),
  });
  const wrist = joint(`wrist ${s}`, elbow, m(WRIST_AT), { x: both(55), y: both(30), z: both(70) });
  // Turned the other way round the fan, a finger opens.
  const [a, b, c] = GRASP;
  const axis: Vec3 = R ? [-a, -b, -c] : [-a, b, c];
  const fingers = joint(`fingers ${s}`, wrist, m(KNUCKLE), { hinge: [-5, 80] }, axis);
  const tips = joint(`tips ${s}`, fingers, m(MIDDLE), { hinge: [-5, 90] }, axis);
  const fan = joint(`fan ${s}`, wrist, m(PIVOT), { x: both(40), y: both(40), z: both(60) });
  return { shoulder, elbow, wrist, fingers, tips, fan };
};
const [R, L] = [arm(true), arm(false)];

const loose: Range = { x: both(50), y: both(25), z: both(50) };
const more: Range = { x: both(40), y: both(20), z: both(40) };

const SLEEVE: Vec3[] = [
  [0.575, 1.66, -0.1],
  [0.66, 1.27, 0.02],
  [0.755, 0.9, 0.16],
  [0.86, 0.52, 0.34],
];
const RIBBON: Vec3[] = [
  [0.22, 2.12, 0.17],
  [0.6, 2.2, 0.36],
  [0.98, 1.92, 0.46],
  [1.2, 1.5, 0.58],
  [1.45, 1.06, 0.6],
];
const HAIR: readonly Vec3[][] = [
  [
    [0, 2.56, 0.13],
    [0, 2.12, 0.255],
    [0, 1.66, 0.35],
    [0, 1.2, 0.43],
    [0.02, 0.7, 0.56],
  ],
  [
    [0.09, 2.54, 0.09],
    [0.185, 2.1, 0.225],
    [0.25, 1.68, 0.33],
    [0.32, 1.28, 0.44],
    [0.45, 0.88, 0.6],
  ],
];
const LOCK: Vec3[] = [
  [0.118, 2.5, -0.045],
  [0.142, 2.26, -0.135],
  [0.156, 1.98, -0.196],
  [0.18, 1.66, -0.215],
];
const twin = (
  name: string,
  on: readonly [number, number],
  pts: Vec3[],
  first: Range,
  rest: Range,
) =>
  [
    chain(`${name} R`, on[0], pts, first, rest),
    chain(`${name} L`, on[1], pts.map(left), first, rest),
  ] as const;

/** Where a panel hangs at the height `y`, `deg` from ahead to her right: on the skirt's row there. */
export const skirtAt = (deg: number, y: number, off = 0): Vec3 => {
  let i = 0;
  while (i < SKIRT.length - 2 && y < SKIRT[i + 1][0]) {
    i++;
  }
  const t = Math.min(1, Math.max(0, (SKIRT[i][0] - y) / (SKIRT[i][0] - SKIRT[i + 1][0])));
  const [, w, f, b, z] = curve(SKIRT, i + t);
  const a = (deg * Math.PI) / 180;
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return [s * (w + off), y, z - c * ((c > 0 ? f : b) + off)];
};

export const JOINT = {
  PELVIS,
  CHEST,
  NECK,
  HEAD,
  SHOULDER_R: R.shoulder,
  ELBOW_R: R.elbow,
  WRIST_R: R.wrist,
  FINGERS_R: R.fingers,
  TIPS_R: R.tips,
  FAN_R: R.fan,
  SHOULDER_L: L.shoulder,
  ELBOW_L: L.elbow,
  WRIST_L: L.wrist,
  FINGERS_L: L.fingers,
  TIPS_L: L.tips,
  FAN_L: L.fan,
  // The circle and the wind in it turn about z, each its own way; tipped a little by x and y.
  CIRCLE: joint('circle', CHEST, CIRCLE.at, { x: both(20), y: both(20), z: FREE }),
  GUSTS: joint('gusts', CHEST, CIRCLE.at, { x: both(20), y: both(20), z: FREE }),
} as const;

/** The chains, each 3 or 4 joints and its tip; the right one first where there are two. */
export const CHAINS = {
  /** Her under-robe, one column from the hips: her legs, as far as anyone sees. */
  under: chain(
    'under',
    PELVIS,
    [
      [0, 1.42, 0.008],
      [0, 1.02, 0.03],
      [0, 0.62, 0.075],
      [0, 0.16, 0.17],
    ],
    { x: [-35, 45], y: both(15), z: both(25) },
    { x: both(30), y: both(10), z: both(20) },
  ),
  /** Her outer robe's panels: three to the right from ahead to behind, then the left's. */
  panels: [1, -1].flatMap(s =>
    PANELS.map(({ deg, end }, i) =>
      chain(
        `panel ${s > 0 ? 'R' : 'L'}${i}`,
        PELVIS,
        [...PANEL_AT, end].map(y => skirtAt(deg * s, y)),
        { x: both(40), y: both(12), z: both(40) },
        more,
      ),
    ),
  ),
  sleeves: twin('sleeve', [R.elbow, L.elbow], SLEEVE, loose, more),
  hair: [
    chain('hair M', HEAD, HAIR[0], loose, more),
    ...twin('hair', [HEAD, HEAD], HAIR[1], loose, more),
  ],
  locks: twin('lock', [HEAD, HEAD], LOCK, loose, more),
  ribbons: twin('ribbon', [CHEST, CHEST], RIBBON, loose, more),
  /** What bends as a limb does. */
  neck: {
    j: [NECK, HEAD],
    pts: [
      [0, 2.31, 0.03],
      [0, 2.43, 0.02],
      [0, 2.6, 0.005],
    ],
  } as Chain,
  trunk: {
    j: [PELVIS, CHEST],
    pts: [
      [0, 1.5, 0],
      [0, 1.78, 0],
      [0, 2.31, 0.03],
    ],
  } as Chain,
  arms: [
    { j: [R.shoulder, R.elbow], pts: [SHOULDER_AT, ELBOW_AT, WRIST_AT] },
    { j: [L.shoulder, L.elbow], pts: [left(SHOULDER_AT), left(ELBOW_AT), left(WRIST_AT)] },
  ] as readonly Chain[],
};

/** The end of her fan as it stands shut; open, the middle leaf's. */
const FAN_TIP = along(PIVOT, GRASP, FAN.long);
/** Named points: the joint each rides on, and its place at rest. */
export const POINTS = {
  fanR: { on: R.fan, at: FAN_TIP },
  fanL: { on: L.fan, at: left(FAN_TIP) },
  handR: { on: R.wrist, at: GRIP },
  handL: { on: L.wrist, at: left(GRIP) },
  chest: { on: CHEST, at: [0, 2.05, -0.16] },
  eyes: { on: HEAD, at: [0, 2.608, -0.15] },
  circle: { on: CHEST, at: CIRCLE.at },
  hem: { on: CHAINS.under.j[2], at: [0, 0.16, 0.17] },
} as const satisfies Record<string, { on: number; at: Vec3 }>;
export type Point = keyof typeof POINTS;

/** Every chain: what bends round a joint, and the way its bones go there. */
export const BENT: readonly Chain[] = [
  CHAINS.under,
  ...CHAINS.panels,
  ...CHAINS.sleeves,
  ...CHAINS.hair,
  ...CHAINS.locks,
  ...CHAINS.ribbons,
  CHAINS.neck,
  CHAINS.trunk,
  ...CHAINS.arms,
];
