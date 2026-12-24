import { beforeAll, describe, expect, it } from 'vitest';
import { nearest } from '../../shared/maths/triangle';
import { STRIDE, add } from '../mesh';
import type { Vec3 } from '../mesh';
import { load, replay } from '../pose/report/run';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { stance } from '../soldier/stance';
import { blendHunter, hunterPose, hunterRig } from './animation';
import type { HunterPiece } from './animation';
import { kneeCap } from './knee';
import { HUNTER_REST } from './rest';

beforeAll(load, 60000);

const KNEES = [
  [J.THIGH_L, J.SHIN_L],
  [J.THIGH_R, J.SHIN_R],
];
/** Rigs of the leg's skin alone and of the caps alone: a `cover` of their own, so none is a match's. */
const skin = hunterRig(1, name => name !== 'Marine anatomy', false, 40);
const caps = hunterRig(1, name => !name.startsWith('Patella'), false, 41);

const W = new Float64Array(3);
/** The signed distance from `p` to the triangles `P` (six floats a vertex, room for one more at the end). */
const off = (P: Float64Array, p: Vec3) => {
  const at = P.length - 6;
  P.set(p, at);
  let best = Infinity,
    side = 1;
  for (let t = 0; t < at; t += 18) {
    nearest(P, at, t, t + 6, t + 12, W);
    const mix = (r: number) => W[0] * P[t + r] + W[1] * P[t + 6 + r] + W[2] * P[t + 12 + r];
    const d = [0, 1, 2].map(r => p[r] - mix(r));
    const far = Math.hypot(...d);
    if (far < best) {
      best = far;
      side = d[0] * mix(3) + d[1] * mix(4) + d[2] * mix(5) < 0 ? -1 : 1;
    }
  }
  return best * side;
};

const placed = (v: ArrayLike<number>, i: number, at: Vec3, q: Quat): Vec3 =>
  add(at, turn(q, [v[i], v[i + 1], v[i + 2]]));

/** The leg's skin round the knee `shin` in the pose, for off(). */
const legOf = ([thigh, shin]: number[], pos: Vec3[], rot: Quat[]) => {
  const all: number[] = [];
  for (const band of skin.bands) {
    if (band.b === thigh || band.b === shin) {
      blendHunter(all, band, pos, rot);
    }
  }
  for (const { joint, vertices: v } of skin.pieces) {
    for (let i = 0; (joint === thigh || joint === shin) && i < v.length; i += STRIDE) {
      const n = turn(rot[joint], [v[i + 3], v[i + 4], v[i + 5]]);
      all.push(...placed(v, i, pos[joint], rot[joint]), ...n, 0, 0, 0, 0);
    }
  }
  const near: number[] = [];
  for (let i = 0; i < all.length; i += 3 * STRIDE) {
    if (Math.hypot(...[0, 1, 2].map(k => all[i + k] - pos[shin][k])) < 0.26) {
      [0, 1, 2].forEach(k => near.push(...all.slice(i + k * STRIDE, i + k * STRIDE + 6)));
    }
  }
  return Float64Array.from([...near, 0, 0, 0, 0, 0, 0]);
};

/** A cap's own points once each, and those of its upper rim. */
const pointsOf = ({ vertices: v }: HunterPiece) => {
  const all = new Map<string, number>();
  for (let i = 0; i < v.length; i += STRIDE) {
    all.set([v[i], v[i + 1], v[i + 2]].map(x => x.toFixed(4)).join(), i);
  }
  const top = Math.max(...[...all.values()].map(i => v[i + 1]));
  return { all: [...all.values()], rim: [...all.values()].filter(i => v[i + 1] > top - 0.002) };
};

/** The widest gap behind the caps' upper rims over a move, and the least clearance of the caps. */
const gapOf = (move: string) => {
  let gap = 0,
    clear = Infinity;
  replay({ role: 'hunter', move }, ({ i, p, r }) => {
    if (i % 10) {
      return;
    }
    const { s, yaw } = stance(r);
    const pos = hunterPose(s.pos, s.rot, [p.x, p.y, p.z], yaw);
    for (const knee of KNEES) {
      const leg = legOf(knee, pos, s.rot);
      const cap = caps.pieces.find(piece => piece.joint === knee[1])!;
      const [at, q] = kneeCap(knee[1], pos, s.rot);
      const { all, rim } = pointsOf(cap);
      const far = new Map(all.map(k => [k, off(leg, placed(cap.vertices, k, at, q))]));
      gap = Math.max(gap, ...rim.map(k => far.get(k)!));
      clear = Math.min(clear, ...far.values());
    }
  });
  return [gap, clear];
};

describe("the Hunter's knee cap (the user, 2026-12-24: it stood off the bent knee like a bucket)", () => {
  // Rigid on the shin, its upper rim stood 9.9 cm off the thigh in the idle, 15 at a run, 16 in a slide.
  it.each([
    ['idle', 0.025],
    ['run', 0.04],
    ['jump', 0.04],
    ['crouch', 0.04],
    ['slide', 0.04],
  ])('lies on the leg and never through it: %s', (move, most) => {
    const [gap, clear] = gapOf(move);
    expect(gap).toBeLessThan(most);
    expect(clear).toBeGreaterThan(0);
  });

  it('is a rigid piece of its own a leg, far and near, where it was modelled on a straight leg', () => {
    for (const lod of [0, 1] as const) {
      const own = hunterRig(lod).pieces.filter(piece => piece.knee);
      expect(own.map(piece => piece.joint).sort()).toEqual([J.SHIN_L, J.SHIN_R].sort());
      expect(own.every(piece => piece.gilt)).toBe(true);
    }
    const still = HUNTER_REST.map(() => [0, 0, 0, 1] as Quat);
    const [at, q] = kneeCap(J.SHIN_L, HUNTER_REST, still);
    at.forEach((x, k) => expect(x).toBeCloseTo(HUNTER_REST[J.SHIN_L][k], 9));
    expect(Math.abs(q[3])).toBeCloseTo(1, 9);
  });
});
