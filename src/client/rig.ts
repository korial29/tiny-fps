// The human rig shared by the own body and the other runners: named joints in a tree, their rest
// offsets for a 1.8 m runner, a pose as local rotations, and the forward kinematics that turn a
// pose into joint positions and axes. The skin (skin.ts) and the animation (gait.ts) build on it.
import type { Vec3 } from './mesh';

/** A unit quaternion, x, y, z, w. */
export type Quat = [number, number, number, number];

/**
 * Joints, parents before children. Rest pose: standing, arms down a little away from the body,
 * facing -z (yaw 0), +x to the runner's right, y up, feet on y = 0.
 */
export const JOINT = {
  PELVIS: 0,
  SPINE: 1,
  CHEST: 2,
  NECK: 3,
  HEAD: 4,
  CLAVICLE_L: 5,
  ARM_L: 6,
  FOREARM_L: 7,
  HAND_L: 8,
  CLAVICLE_R: 9,
  ARM_R: 10,
  FOREARM_R: 11,
  HAND_R: 12,
  THIGH_L: 13,
  SHIN_L: 14,
  FOOT_L: 15,
  TOE_L: 16,
  THIGH_R: 17,
  SHIN_R: 18,
  FOOT_R: 19,
  TOE_R: 20,
} as const;

export const JOINTS = Object.keys(JOINT).length;

/** The parent of each joint, -1 for the pelvis (the root). */
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19];

/** Each joint's offset from its parent in the rest pose, metres; the pelvis's from the feet origin. */
export const REST: Vec3[] = [
  [0, 0.98, 0],
  [0, 0.12, 0],
  [0, 0.2, 0],
  [0, 0.22, 0],
  [0, 0.1, 0],
  [-0.04, 0.17, 0],
  [-0.15, 0, 0],
  [-0.03, -0.29, 0],
  [0, -0.26, 0],
  [0.04, 0.17, 0],
  [0.15, 0, 0],
  [0.03, -0.29, 0],
  [0, -0.26, 0],
  [-0.1, -0.05, 0],
  [0, -0.44, 0],
  [0, -0.43, 0],
  [0, -0.04, -0.13],
  [0.1, -0.05, 0],
  [0, -0.44, 0],
  [0, -0.43, 0],
  [0, -0.04, -0.13],
];

/** The builds a runner can have (PlayerInfo.body): today's man, and the woman. */
export const BUILD = { MALE: 0, FEMALE: 1 } as const;

/**
 * The woman's rest offsets: the same legs under a shorter trunk (3 cm less to the head joint),
 * narrower shoulders (the joint 16.7 cm out, not 19), hips 4 mm wider apart, shorter arms. The
 * pelvis, the legs and the feet are the man's, so the gait's leg lengths hold for both.
 */
const REST_F: Vec3[] = REST.map(v => [...v] as Vec3);
REST_F[1] = [0, 0.115, 0];
REST_F[2] = [0, 0.19, 0];
REST_F[3] = [0, 0.21, 0];
REST_F[4] = [0, 0.095, 0];
[-1, 1].forEach((s, i) => {
  REST_F[5 + 4 * i] = [0.035 * s, 0.16, 0];
  REST_F[6 + 4 * i] = [0.132 * s, 0, 0];
  REST_F[7 + 4 * i] = [0.026 * s, -0.275, 0];
  REST_F[8 + 4 * i] = [0, -0.25, 0];
  REST_F[13 + 4 * i] = [0.104 * s, -0.05, 0];
});

/**
 * The skeletons, the indices of RESTS: the two builds' (BUILD, the same numbers) and the
 * xeno's. A skeleton is only bone lengths: what reads a build as the woman (her hair, her
 * head's scale, her face) keeps the build, the man's for the xeno (skeletonOf()).
 */
export const SKELETON = { MAN: BUILD.MALE, WOMAN: BUILD.FEMALE, XENO: 2 } as const;

/**
 * The xeno's own skeleton (the user, 2026-12-08: longer arms, the hands hanging at mid-thigh
 * standing, after a reference sculpt): the man's, its upper arms XENO_ARM and its forearms
 * XENO_FORE times as long, each along the man's bone, so every bone's way is the man's.
 */
// Matched to a reference picture's length ratios (2026-12-09: the upper arm about 0.15 of its
// standing height, the forearm a little longer, 0.16, the fingertips near the knees; 1.07 and 1.3
// before). The forearm the man's (the user, 2026-12-09: shorter arms, normal hands; 1.12 before):
// the wrist where the reference's hangs; its hand, the man's, ends 6 cm over the reference's long
// one.
export const [XENO_ARM, XENO_FORE] = [0.93, 1];
/**
 * Its shins against the man's (the user, 2026-12-08, sixth pass, after the reference's legs: a
 * shorter shin slanting back to a high ankle, over a long metatarsal, FOOT_TIP in
 * xeno/data/limbs.ts). The gait's leg maths keeps the man's lengths: the prowl (soldier/prowl.ts)
 * reaches its legs again on any floor.
 */
// 0.8 on 2026-12-09 (a reference picture's ratios: the shin about 0.19 of its height over a
// metatarsal of 0.12; 0.72 before). 0.88 later that day (the user: "lengthen the shin below a
// little"; 0.8 before): 0.38 m, 0.9 over-extended its trailing hip running.
export const XENO_SHIN = 0.88;
/**
 * How much further out its shoulder joints are than the man's, metres (the user, 2026-12-08: "I
 * feel the arms should be shifted outward; in fact they are sunk too far into the body"): the
 * upper arm starts outside the rib cage, hanging close by it, not splayed. 0.03 on pass 20g, less
 * on 20h (the user, 2026-12-08: "un peu moins écartés", a little less spread).
 */
// 0 on 2026-12-10 (the shoulder girdle after human anatomy: the collarbones no longer rolled 0.5
// rad forward standing, STAND_PROTRACT in xeno/data/stand.ts, which drew the joints 2 cm in): the
// standing shoulders' width the user approved that day (PR #723, 0.38 m between the joints) kept.
// 0.004 later that day, with the collarbones dropped back to PR #723's shoulder height
// (STAND_SLUMP, STAND_PROTRACT): the same 0.378 m width.
export const XENO_SHOULDER = 0.004;
/**
 * Its trunk against the man's, up the spine, the chest, the neck's root and the collarbones (a
 * reference picture's ratios, 2026-12-09: the shoulder joint about 0.19 of its standing height over
 * the hip's, the man's 0.27; 0.7 so its shoulders' tops stand 0.24 of its height under its crown,
 * its bust 0.2 of it, on the man's neck). Its neck is the man's (the user, 2026-12-09: a 2.1 then 3 times
 * longer neck was "far too long, keep master's size").
 */
export const XENO_TRUNK = 0.7;
/**
 * Its thighs against the man's (a reference picture's ratios, 2026-12-09: the hip joint 0.55 of
 * its standing height over straight legs, the thigh 0.3 of it), along the man's bone.
 */
// 1.16 later that day (the user: "shorten the thighs a little"; 1.25 before): 0.51 m; 1.12
// over-extended its trailing hip running (pose-report run, 6°).
export const XENO_THIGH = 1.16;
const REST_X: Vec3[] = REST.map(v => [...v] as Vec3);
for (const j of [JOINT.SPINE, JOINT.CHEST, JOINT.NECK, JOINT.CLAVICLE_L, JOINT.CLAVICLE_R]) {
  REST_X[j] = [REST[j][0], REST[j][1] * XENO_TRUNK, REST[j][2]];
}
REST_X[JOINT.ARM_R] = [REST[JOINT.ARM_R][0] + XENO_SHOULDER, 0, 0];
REST_X[JOINT.ARM_L] = [REST[JOINT.ARM_L][0] - XENO_SHOULDER, 0, 0];
for (const j of [JOINT.FOREARM_L, JOINT.FOREARM_R]) {
  REST_X[j] = REST[j].map(v => v * XENO_ARM) as Vec3;
}
for (const j of [JOINT.HAND_L, JOINT.HAND_R]) {
  REST_X[j] = REST[j].map(v => v * XENO_FORE) as Vec3;
}
for (const j of [JOINT.FOOT_L, JOINT.FOOT_R]) {
  REST_X[j] = REST[j].map(v => v * XENO_SHIN) as Vec3;
}
for (const j of [JOINT.SHIN_L, JOINT.SHIN_R]) {
  REST_X[j] = REST[j].map(v => v * XENO_THIGH) as Vec3;
}

/** Each skeleton's rest offsets (SKELETON): the man's, the woman's, the xeno's. */
export const RESTS: Vec3[][] = [REST, REST_F, REST_X];

/** The skeleton of a runner of build `build` (BUILD), the xeno's whatever its build when `xeno`. */
export const skeletonOf = (build: number, xeno = false): number => (xeno ? SKELETON.XENO : build);

/** A pose: where the runner stands, how it faces, and each joint's rotation from its rest. */
export interface Pose {
  /** The feet origin in the world (the player's position). */
  at: Vec3;
  yaw: number;
  /** Offset of the pelvis from its rest place, in the runner's frame (a crouch lowers it). */
  hips: Vec3;
  /** Local rotation of each joint, relative to its rest, in its parent's frame. */
  rot: Quat[];
  /** The rest offsets of its skeleton (RESTS), the man's when absent. Copies of a pose keep it. */
  rest?: Vec3[];
}

export const IDENTITY: Quat = [0, 0, 0, 1];

/** The rest pose at `at`, facing `yaw`, on the skeleton `skeleton` (SKELETON). */
export const rest = (at: Vec3 = [0, 0, 0], yaw = 0, skeleton = 0): Pose => ({
  at,
  yaw,
  hips: [0, 0, 0],
  rot: Array.from({ length: JOINTS }, () => [...IDENTITY] as Quat),
  ...(skeleton ? { rest: RESTS[skeleton] } : {}),
});

/** a then b: the rotation b applied in a's frame. */
export const mul = (a: Quat, b: Quat): Quat => {
  // By index: called hundreds of times a frame, taking the arguments apart as `[x, y, z, w]` made
  // a third of the frame's garbage, `turn()`'s with it (2026-12-28).
  const ax = a[0];
  const ay = a[1];
  const az = a[2];
  const aw = a[3];
  const bx = b[0];
  const by = b[1];
  const bz = b[2];
  const bw = b[3];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
};

/** The rotation of `angle` radians about the unit `axis`. */
export const axis = ([x, y, z]: Vec3, angle: number): Quat => {
  const s = Math.sin(angle / 2);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
};

/** v turned by q. */
export const turn = (q: Quat, v: Vec3): Vec3 => {
  const x = v[0];
  const y = v[1];
  const z = v[2];
  const qx = q[0];
  const qy = q[1];
  const qz = q[2];
  const qw = q[3];
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  return [
    x + qw * tx + qy * tz - qz * ty,
    y + qw * ty + qz * tx - qx * tz,
    z + qw * tz + qx * ty - qy * tx,
  ];
};

/** Spherical blend of two rotations, t in [0, 1]. */
export const slerp = (a: Quat, b: Quat, t: number): Quat => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  d *= s;
  if (d > 0.9995) {
    const q = a.map((v, i) => v + (s * b[i] - v) * t) as Quat;
    const n = Math.hypot(...q);
    return q.map(v => v / n) as Quat;
  }
  const th = Math.acos(d);
  const [u, w] = [Math.sin((1 - t) * th), Math.sin(t * th) * s];
  const k = 1 / Math.sin(th);
  return a.map((v, i) => (v * u + b[i] * w) * k) as Quat;
};

/** Every joint's world position and world rotation for the pose. */
export const solve = (p: Pose): { pos: Vec3[]; rot: Quat[] } => {
  const pos: Vec3[] = [];
  const rot: Quat[] = [];
  const root = axis([0, 1, 0], p.yaw);
  const REST = p.rest ?? RESTS[0];
  for (let j = 0; j < JOINTS; j++) {
    const up = PARENT[j];
    const base = up < 0 ? root : rot[up];
    rot[j] = mul(base, p.rot[j]);
    const off = j === 0 ? (REST[0].map((v, i) => v + p.hips[i]) as Vec3) : REST[j];
    const o = turn(base, off);
    const from = up < 0 ? p.at : pos[up];
    pos[j] = [from[0] + o[0], from[1] + o[1], from[2] + o[2]];
  }
  return { pos, rot };
};

/**
 * solve() of the joints `js` alone, each after its parent, which is among them (the legs: the
 * pelvis, then the thighs down): the world positions and rotations of those, the others left out.
 */
export const solveOnly = (p: Pose, js: readonly number[]): { pos: Vec3[]; rot: Quat[] } => {
  const pos: Vec3[] = [];
  const rot: Quat[] = [];
  const root = axis([0, 1, 0], p.yaw);
  const REST = p.rest ?? RESTS[0];
  for (const j of js) {
    const up = PARENT[j];
    const base = up < 0 ? root : rot[up];
    rot[j] = mul(base, p.rot[j]);
    const off = j === 0 ? (REST[0].map((v, i) => v + p.hips[i]) as Vec3) : REST[j];
    const o = turn(base, off);
    const from = up < 0 ? p.at : pos[up];
    pos[j] = [from[0] + o[0], from[1] + o[1], from[2] + o[2]];
  }
  return { pos, rot };
};
