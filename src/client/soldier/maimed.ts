// The Hunter with limbs cut off (limbs.ts): his own rigid pieces less the limb's, and the limb's
// where it fell. Nothing is built for it at the kill: both draw pieces already on the GPU, and only
// the small faces that close the cuts are written each frame. No DOM.
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { hunterPose } from '../hunter/animation';
import { HUNTER_REST } from '../hunter/rest';
import { STRIDE, add, capsule, dress, place, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { solve } from '../rig';
import { OWNER } from '../skin/gash';
import type { Out } from '../verts';
import { hunterPieces } from './hunter';

type Posed = ReturnType<typeof solve>;

/** Whether the joint `j` of a Hunter belongs to the LIMB `limb`. */
export const ofLimb = (j: number, limb: number) => OWNER[j] === limb;

/**
 * Per LIMB the cut's face: the joint it turns with on the body, its middle at rest and its radii. An
 * arm or a leg is cut where the band of its first joint (BENDS), which the body keeps, ends.
 */
const FACES: Record<number, [number, Vec3, Vec3]> = {
  [LIMB.HEAD]: [J.CHEST, [0, 1.86, 0], [0.085, 0.02, 0.085]],
  [LIMB.ARM_L]: [J.ARM_L, [-0.348, 1.395, 0], [0.055, 0.02, 0.075]],
  [LIMB.ARM_R]: [J.ARM_R, [0.348, 1.395, 0], [0.055, 0.02, 0.075]],
  [LIMB.LEG_L]: [J.THIGH_L, [-0.135, 0.94, 0], [0.1, 0.02, 0.12]],
  [LIMB.LEG_R]: [J.THIGH_R, [0.135, 0.94, 0], [0.1, 0.02, 0.12]],
};
/** The face under a head cut off: at the foot of the mask's lining, which reaches down into the neck. */
const NECK: [number, Vec3, Vec3] = [J.HEAD, [0, 1.76, 0], [0.085, 0.02, 0.085]];
/** A unit ball, unlit as the skin's cut faces are. */
const ball = dress(capsule(0, [1], 10, [3, 3]), [1, 1, 1]).map((x, i) =>
  i % STRIDE == 8 ? -2 : x,
);

/** Where the face `f` is in the Hunter's pose `h`. */
const faceOf = ([j, at]: [number, Vec3, Vec3], h: Posed): Vec3 =>
  add(h.pos[j], turn(h.rot[j], sub(at, HUNTER_REST[j])));

/**
 * Draws the face that closes the cut of `limb` in `color`, on the body or on the limb itself (`off`),
 * and returns its middle.
 */
export const face = (out: Out, limb: number, h: Posed, color: number[], off = false): Vec3 => {
  const f = off && limb == LIMB.HEAD ? NECK : FACES[limb];
  const at = faceOf(f, h);
  const q = h.rot[f[0]];
  const on: Vec3[] = [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, -1])];
  place(out, ball, at, on, [0, 0, 0], f[2], color);
  return at;
};

/** How many points of a limb its fall goes by, at most: its floor is looked for among them each frame. */
const POINTS = 150;

/** The Hunter's own joints (hunterPose()) in the runner's pose `s`. */
export const hunterOf = (s: Posed, p: PlayerState): Posed => ({
  ...s,
  pos: hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw),
});

/** The middle of the cut of `limb` on a Hunter posed `h`. */
export const cutAt = (limb: number, h: Posed): Vec3 => faceOf(FACES[limb], h);

/** Points of the LIMB `limb` of a Hunter posed `h`, spread over its far level. */
export const limbPoints = (limb: number, h: Posed): Vec3[] => {
  const own = hunterPieces(0).pieces.filter(x => ofLimb(x.joint, limb));
  const all = own.reduce((n, x) => n + x.vertices.length / STRIDE, 0);
  const step = Math.max(1, Math.ceil(all / POINTS)) * STRIDE;
  const pts: Vec3[] = [];
  for (const { joint, vertices: v } of own) {
    for (let i = 0; i < v.length; i += step) {
      pts.push(add(h.pos[joint], turn(h.rot[joint], [v[i], v[i + 1], v[i + 2]])));
    }
  }
  return pts;
};
