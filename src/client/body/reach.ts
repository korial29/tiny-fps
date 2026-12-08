import { C, S } from '../katana/constants';
import { along } from '../shape/vec';
import { STRIDE, add, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, turn as spin } from '../rig';
import type { Pose, Quat } from '../rig';

import { room } from '../verts';
import type { Out } from '../verts';
import { mesh } from '../render/store';
import type { Pieces } from '../render/store';
import { Y, Z, clamp, dist, inv } from './constants';
import type { Solved } from './types';
import {
  CHEST_AT,
  FADE,
  FORTH_FROM,
  FORTH_MOST,
  FORTH_RATE,
  FULL,
  HIPS_AHEAD,
  HIPS_PITCH,
  KATANA_LEAN,
  LIFT_FROM,
  LYING_CLEAR,
  LYING_D,
  LYING_UP_LEAST,
  LIFT_MOST,
  LIFT_RATE,
  NEAR,
  NEAR_OFF,
  NECK_AHEAD,
  NECK_PITCH,
  OVER_NECK,
  SHOULDERS,
  TRUNK_D,
  TRUNK_W,
  UNDER_HIPS,
} from './data/reach';

// The names importers take from here (along(): the kit's).
export { along };
export {
  HANDS,
  REACH,
  FIST,
  CAPSULE_HOLD,
  CAPSULE_CURL,
  CAPSULE_UP,
  KATANA_LEFT,
} from './data/reach';

/** Draws `vertices` turned by `q` and moved to `at`: a store piece with `pieces`, else into `out`. */
export const placeRigid = (
  out: Out,
  key: string,
  vertices: number[],
  q: Quat,
  at: Vec3,
  pieces?: Pieces,
): void => {
  const part = { vertices };
  if (pieces) {
    const m = mesh(key, o => {
      const from = o.length;
      const a = room(o, part.vertices.length);
      part.vertices.forEach((v, i) => (a[from + i] = v));
      o.length = from + part.vertices.length;
    });
    pieces.push({ m, q, t: at, k: 1 });
    return;
  }
  const [qx, qy, qz, qw] = q;
  const start = out.length;
  const placed = room(out, part.vertices.length);
  for (let i = 0; i < part.vertices.length; i += STRIDE) {
    const x = part.vertices[i],
      y = part.vertices[i + 1],
      z = part.vertices[i + 2];
    const tx = 2 * (qy * z - qz * y),
      ty = 2 * (qz * x - qx * z),
      tz = 2 * (qx * y - qy * x);
    const nx = part.vertices[i + 3],
      ny = part.vertices[i + 4],
      nz = part.vertices[i + 5];
    const ntx = 2 * (qy * nz - qz * ny),
      nty = 2 * (qz * nx - qx * nz),
      ntz = 2 * (qx * ny - qy * nx);
    const k = start + i;
    placed[k] = at[0] + x + qw * tx + qy * tz - qz * ty;
    placed[k + 1] = at[1] + y + qw * ty + qz * tx - qx * tz;
    placed[k + 2] = at[2] + z + qw * tz + qx * ty - qy * tx;
    placed[k + 3] = nx + qw * ntx + qy * ntz - qz * nty;
    placed[k + 4] = ny + qw * nty + qz * ntx - qx * ntz;
    placed[k + 5] = nz + qw * ntz + qx * nty - qy * ntx;
    placed[k + 6] = part.vertices[i + 6];
    placed[k + 7] = part.vertices[i + 7];
    placed[k + 8] = part.vertices[i + 8];
    placed[k + 9] = part.vertices[i + 9];
  }
  out.length = start + part.vertices.length;
};

/** The shortest rotation that turns the direction a into b. */
export const arc = (a: Vec3, b: Vec3): Quat => {
  const [u, v] = [unit(a), unit(b)];
  const q = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
    1 + dot(u, v),
  ];
  const n = Math.hypot(...q) || 1;
  return q.map(c => c / n) as Quat;
};

/**
 * The middle joint of a two-bone limb from `a` toward `b`, bones l1 and l2, bent toward `pole`; and
 * the end it reaches, which is short of `b` when that is out of reach.
 */
export const ik = (
  a: Vec3,
  b: Vec3,
  pole: Vec3,
  l1: number,
  l2: number,
  near = NEAR,
  /** The longest reach, as a share of the arm's full length. */
  full = FULL,
): [Vec3, Vec3] => {
  const d = sub(b, a);
  const n = unit(d);
  const len = Math.max(Math.min(Math.hypot(...d), (l1 + l2) * full), near);
  const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
  const h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
  const p = unit(sub(pole, mix([0, 0, 0], n, dot(pole, n))));
  return [along(along(a, n, x), p, h), along(a, n, len)];
};

/**
 * Turns the limb of root joint j (a shoulder, a hip) in `q` so that its end reaches `to`, the
 * middle joint toward `pole`. `s` is q solved: the bones keep their twist and swing the shortest
 * way. The end joint keeps its own turn in the world (a foot stays flat) or follows the bone (a hand).
 * With `off`, the place `off` before `to` is what the limb folds to; its end goes `off` from there.
 */
export const reach = (
  q: Pose,
  s: Solved,
  j: number,
  to: Vec3,
  pole: Vec3,
  flat = false,
  off?: Vec3,
) => {
  const [a, b, c] = [s.pos[j], s.pos[j + 1], s.pos[j + 2]];
  const [l1, l2] = [dist(a, b), dist(b, c)];
  const [e, f] = off
    ? ik(a, add(ik(a, sub(to, off), pole, l1, l2)[1], off), pole, l1, l2, NEAR_OFF)
    : ik(a, to, pole, l1, l2);
  const r1 = mul(arc(sub(b, a), sub(e, a)), s.rot[j]);
  const r2 = mul(arc(sub(c, b), sub(f, e)), s.rot[j + 1]);
  q.rot[j] = mul(inv(s.rot[PARENT[j]]), r1);
  q.rot[j + 1] = mul(inv(r1), r2);
  if (flat) {
    q.rot[j + 2] = mul(inv(r2), s.rot[j + 2]);
  }
};

/** The part of `v` across the unit vector `u`. */
export const across = (v: Vec3, u: Vec3): Vec3 => along(v, u, -dot(v, u));
/** The twist of the turn `q` about the unit axis `b`, radians in [-PI, PI]. */
export const twist = (q: Quat, b: Vec3): number => {
  const t = 2 * Math.atan2(q[0] * b[0] + q[1] * b[1] + q[2] * b[2], q[3]);
  return t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t;
};
/** The rotation `r` turned the shortest way so that its bone of rest offset `rest` lies along `d`. */
export const lay = (r: Quat, rest: Vec3, d: Vec3): Quat => mul(arc(spin(r, rest), d), r);

const fade = (past: number) => clamp(1 - past / FADE);
/** The trunk's line: from under the hips to the neck. */
export type Trunk = [Vec3, Vec3];
export const trunkOf = (s: Solved): Trunk => [
  add(s.pos[J.PELVIS], [0, -UNDER_HIPS, 0]),
  s.pos[J.NECK],
];
/**
 * The trunk of `s` as it stands still under `eye`, facing `yaw` and looking `pitch`: at its height,
 * without the lean of a stride, which swings the hips 20 cm to each side at a change of direction.
 */
export const upright = (s: Solved, eye: Vec3, yaw: number, pitch: number): Trunk => {
  const [a, b] = trunkOf(s);
  const under = (y: number, ahead: number): Vec3 => [
    eye[0] - Math.sin(yaw) * ahead,
    y,
    eye[2] - Math.cos(yaw) * ahead,
  ];
  return [
    under(a[1], HIPS_AHEAD + HIPS_PITCH * pitch),
    under(b[1], NECK_AHEAD + NECK_PITCH * pitch),
  ];
};
/**
 * How far forward (along the body's front, `yaw`) the point `p` must go to be in sight from `eye`
 * and out of the trunk: an upright ellipse TRUNK_W by TRUNK_D round its line. Under the chest, the
 * line from the eye over its front hides what is behind it, so a point there must be ahead of that
 * line. 0 when it is clear already, or beside the trunk.
 */
export const outOf = ([a, b]: Trunk, yaw: number, eye: Vec3, p: Vec3): number => {
  const c = mix(a, b, clamp((p[1] - a[1]) / (b[1] - a[1])));
  /** On the body's right and front, from the trunk's line at that height. */
  const [side, front] = [
    (v: Vec3) => v[0] * Math.cos(yaw) - v[2] * Math.sin(yaw),
    (v: Vec3) => -v[0] * Math.sin(yaw) - v[2] * Math.cos(yaw),
  ];
  const d = sub(p, c);
  const [off, ahead] = [Math.abs(side(d)), front(d)];
  const round =
    p[1] >= a[1]
      ? (TRUNK_D * Math.sqrt(Math.max(0, 1 - (off / TRUNK_W) ** 2)) - ahead) *
        fade(off - TRUNK_W) *
        fade(p[1] - b[1] - OVER_NECK)
      : 0;
  // The chest stands out as far all the way to the shoulders: the line from the eye over it.
  const top = b[1] - CHEST_AT;
  const e = front(sub(eye, c));
  const over =
    eye[1] > top
      ? (e + ((TRUNK_D - e) * (eye[1] - Math.min(p[1], top))) / (eye[1] - top) - ahead) *
        fade(off - SHOULDERS) *
        fade(p[1] - top)
      : 0;
  return Math.max(0, round, over);
};

/**
 * How far along `up` (a world direction) the point `p` must go to be in sight from `eye` over a
 * chest that lies back under it, as in a slide: past LYING_CLEAR over the line from the eye across
 * the chest's front, CHEST_AT under the neck and LYING_D off the line from the chest joint to the
 * neck (the upper chest, flatter than the whole trunk). Forward is no way out there (outOf()): the
 * belly and the legs go on ahead. 0 when it is clear, or beside the chest.
 */
export const overLying = (
  chest: Vec3,
  neck: Vec3,
  yaw: number,
  eye: Vec3,
  p: Vec3,
  up: Vec3,
): number => {
  const [sn, cs] = [Math.sin(yaw), Math.cos(yaw)];
  /** On the body's front and right. */
  const front = (v: Vec3) => -v[0] * sn - v[2] * cs;
  const side = (v: Vec3) => v[0] * cs - v[2] * sn;
  // The chest's line up to the neck, and its front across it, in the body's upright plane.
  const [b, t] = [neck, sub(neck, chest)];
  const l = Math.hypot(front(t), t[1]) || 1;
  const [df, dy] = [front(t) / l, t[1] / l];
  const n = sub(b, eye);
  const ef = front(n) - df * CHEST_AT + dy * LYING_D;
  const ey = n[1] - dy * CHEST_AT - df * LYING_D;
  // Off the line from the eye over the chest, away from the body.
  const m = Math.hypot(ef, ey) || 1;
  const [mf, my] = [-ey / m, ef / m];
  const d = sub(p, eye);
  const short = LYING_CLEAR - (front(d) * mf + d[1] * my);
  if (short <= 0) {
    return 0;
  }
  const k = Math.max(front(up) * mf + up[1] * my, LYING_UP_LEAST);
  return (short / k) * fade(Math.abs(side(sub(p, b))) - SHOULDERS);
};

/** The shoulder of arm `j` of `q` (`s` solved) goes with the hand at `at`: up as it rises over it, forward as it reaches out. */
export const shrug = (q: Pose, s: Solved, j: number, at: Vec3) => {
  const sd = j === J.ARM_L ? -1 : 1;
  const d = sub(at, s.pos[j]);
  const [up, out] = [
    clamp((d[1] + LIFT_FROM) * LIFT_RATE, 0, LIFT_MOST),
    clamp((Math.hypot(...d) - FORTH_FROM) * FORTH_RATE, 0, FORTH_MOST),
  ];
  q.rot[j - 1] = mul(q.rot[j - 1], mul(axis(Y, sd * out), axis(Z, sd * up)));
};

/** How far the left fist's fingers lean toward the blade (KATANA_LEAN), as [sin, cos]. */
export const KATANA_TILT = [Math.sin(KATANA_LEAN), Math.cos(KATANA_LEAN)];
export const [S0, C0] = [S, C];
