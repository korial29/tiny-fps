import { add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { clamp } from './constants';
import { EXTEND, FLEX, RADIAL, SLACK, ULNAR } from './data/wrist';
import { ik } from './reach';
import { along } from '../shape/vec';

/**
 * The gun hand's wrist kept within a man's bend (data/wrist.ts): where the gun must go, and the
 * elbow with it, so that the arm carries the aim rather than the wrist. With the hand's frame set
 * by the gun (its back `back`, its fingers `fingers`, world directions) and its wrist at `at`, the
 * arm from the shoulder `shoulder` (upper arm `l1`, forearm `l2`) is folded toward `pole` as the
 * pose does; the forearm's line seen from the hand is brought back within the limits, and the
 * wrist moved, with the elbow, so that the upper arm still reaches it from the shoulder.
 * `share` (0 to 1) takes that fraction of the way back to the limits, so the hold eases into it.
 * Returns the move of the wrist (world) and the elbow it leaves, or none when the wrist is within.
 */
export const keepWrist = (
  shoulder: Vec3,
  at: Vec3,
  back: Vec3,
  fingers: Vec3,
  pole: Vec3,
  l1: number,
  l2: number,
  share = 1,
): [Vec3, Vec3] | undefined => {
  const [elbow] = ik(shoulder, at, pole, l1, l2);
  // The forearm from the wrist toward the elbow, in the hand's frame: along `up` when straight,
  // toward `back` when the hand bends back, toward `side` (the little finger's) when it bends toward
  // the little finger.
  const up: Vec3 = [-fingers[0], -fingers[1], -fingers[2]];
  const side = cross(back, up);
  const a = unit(sub(elbow, at));
  const [x, y, z] = [dot(a, back), dot(a, up), dot(a, side)];
  const bend = Math.atan2(x, y);
  const turn = Math.atan2(z, y);
  const b = bend + (clamp(bend, -FLEX, EXTEND) - bend) * share;
  const t = turn + (clamp(turn, -RADIAL, ULNAR) - turn) * share;
  if (b === bend && t === turn) {
    return undefined;
  }
  const want = unit(
    add(add(mix([0, 0, 0], back, Math.tan(b)), up), mix([0, 0, 0], side, Math.tan(t))),
  );
  const to = add(at, mix([0, 0, 0], want, l2));
  const move = sub(add(shoulder, mix([0, 0, 0], unit(sub(to, shoulder)), l1)), to);
  return [move, add(to, move)];
};

/**
 * The pole that turns the gun arm's elbow about the line from the shoulder `shoulder` to the wrist
 * `at` (upper arm `l1`, forearm `l2`, folded toward `pole`) the least way that brings the wrist
 * back within its side bend (RADIAL, ULNAR), the hand's frame (its back `back`, its fingers
 * `fingers`) and the wrist left where they are: the arm follows rather than the wrist wring, and
 * the gun keeps its aim (the user, 2026-12-08). The whole way when no turn reaches the limit.
 * Returns the pole (`pole` itself when the wrist is within) and how far short of the limit the
 * best turn falls, as a share of the circle's reach (0 when it gets there).
 */
export const poleWithin = (
  shoulder: Vec3,
  at: Vec3,
  back: Vec3,
  fingers: Vec3,
  pole: Vec3,
  l1: number,
  l2: number,
): [Vec3, number] => {
  const [elbow] = ik(shoulder, at, pole, l1, l2);
  // The forearm seen from the hand: toward its little finger's side (`side`) and along it (`up`,
  // against the fingers).
  const side = cross(fingers, back);
  const [fx, fy, fz] = [elbow[0] - at[0], elbow[1] - at[1], elbow[2] - at[2]];
  const turn = Math.atan2(
    fx * side[0] + fy * side[1] + fz * side[2],
    -(fx * fingers[0] + fy * fingers[1] + fz * fingers[2]),
  );
  const t = clamp(turn, -RADIAL - SLACK, ULNAR + SLACK);
  if (t === turn) {
    return [pole, 0];
  }
  // The elbow on its circle about the shoulder's line to the wrist: centre `c`, at angle `a` from
  // where it is, `c + u cos a + v sin a`. Its side bend is t where `g` is across the forearm, that
  // is where `k0 + k1 cos a + k2 sin a` is 0.
  const n = unit(sub(at, shoulder));
  const c = along(shoulder, n, dot(sub(elbow, shoulder), n));
  const u = sub(elbow, c);
  const v = cross(n, u);
  const g = along(side, fingers, Math.tan(t));
  const [k0, k1, k2] = [dot(sub(c, at), g), dot(u, g), dot(v, g)];
  const r = Math.hypot(k1, k2);
  const phi = Math.atan2(k2, k1);
  let a = phi + (k0 > 0 ? Math.PI : 0);
  if (Math.abs(k0) < r) {
    const d = Math.acos(-k0 / r);
    const [a0, a1] = [wrap(phi + d), wrap(phi - d)];
    a = Math.abs(a0) < Math.abs(a1) ? a0 : a1;
  }
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  return [
    [u[0] * ca + v[0] * sa, u[1] * ca + v[1] * sa, u[2] * ca + v[2] * sa],
    Math.max(0, Math.abs(k0) / r - 1),
  ];
};

/** The angle `x` within ±π. */
const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
