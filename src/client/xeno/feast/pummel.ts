import { EXEC } from '../../../shared/constants/health';
import { inv } from '../../body/constants';
import { reach } from '../../body/reach';
import { basis, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, solve } from '../../rig';
import type { Pose } from '../../rig';
import { EXECUTE, PUMMEL } from './constants';
import { along, clamp, ease, facing, limb, num, off, wrap, X } from './helpers';
import { kneeling } from './prey';

/** A fists' execution's killer, in its lock: his blows are drawn (pummel()), no weapon in hand. */
export const pummeling = (p: { exec?: number; lock?: number; wield?: boolean }): boolean =>
  p.exec === EXEC.KILLER && !!p.lock && !p.wield;

/** The victim of a fists' execution as the killer last saw him: his feet, and his belly and head when drawn. */
export interface Prey {
  feet: Vec3;
  belly?: Vec3;
  head?: Vec3;
}

/**
 * The swordsman's legs through the katana's execution (the user, 2026-11-19: he stood fixed to the
 * floor): keys [tick of the lock, hips forward, hips down, right foot forward, right foot up]
 * (metres). He draws back, lunges onto his right foot behind the thrust, comes back as he draws
 * the blade out, rises as he raises it, then steps in and sinks under the cut down, and stands
 * up again after it.
 */
const [c0, home] = [EXEC.CUTS[0], EXECUTE.KNEEL[0]];
const [top, down] = [EXECUTE.RAISE[0] + EXECUTE.RAISE[1], EXEC.TICKS - 1];
export const LUNGE = [
  [c0 - 4, 0, 0, 0, 0],
  // A tick from the draw and two from the strike, not three each: the thrust strikes 8 ticks in since
  // the user's quicker cuts (2026-11-28), not 10: the lunge keeps 5 ticks between, and is
  // further on by the last key (0.1, 0.08, 0.2, 0.07 before), so that its last two ticks are no jump.
  [c0 + 1, -0.07, 0.05, 0, 0],
  [home - 2, 0.15, 0.1, 0.25, 0.06],
  [home, 0.26, 0.15, 0.34, 0],
  [home + 7, 0.26, 0.15, 0.34, 0],
  [home + 14, 0.1, 0.06, 0.18, 0.06],
  [top - 6, 0, 0.02, 0, 0],
  [top, -0.04, 0, 0, 0],
  [down - 9, -0.04, 0, 0, 0],
  [down - 4, 0.04, 0.06, 0.14, 0.06],
  [down, 0.14, 0.15, 0.26, 0],
  [down + 16, 0.14, 0.15, 0.26, 0],
  [down + 30, 0.04, 0.05, 0.1, 0.05],
  [down + 40, 0, 0, 0, 0],
];

/** The swordsman's `pose` `e` ticks into the katana's execution (past EXEC.TICKS after the kill): his hips and his right foot on LUNGE, the left where it stands. */
export const lunge = (pose: Pose, e: number): Pose => {
  const [fwd, sink, step, up] = along(
    LUNGE.map(([t, ...v], i) => [t, v, i == 3 || i == 10] as [number, number[], boolean]),
    e,
    (a, b, u) => a.map((v, j) => num(v, b[j], u)),
  );
  if (!(fwd || sink || step || up)) {
    return pose;
  }
  const q: Pose = { ...pose, rot: pose.rot.slice() };
  const [r, , f] = basis(q.yaw, 0);
  const was = solve(q);
  q.hips = [q.hips[0], q.hips[1] - sink, q.hips[2] - fwd];
  for (const [j, a, h] of [
    [J.THIGH_L, 0, 0],
    [J.THIGH_R, step, up],
  ]) {
    reach(q, solve(q), j, off(was.pos[j + 2], r, f, 0, a, h), [f[0], 0.3, f[2]]);
    // The sole as it lay, whatever the shin does over it.
    q.rot[j + 2] = mul(inv(solve(q).rot[j + 1]), was.rot[j + 2]);
  }
  return q;
};

/**
 * The killer's `pose` in the fists' execution `e` ticks into its lock (past EXEC.TICKS after the
 * kill, a fraction between ticks), on `prey`: turned to him, the blows of PUMMEL, his feet where
 * they were. Faded out over the end of AFTER.
 */
export const pummel = (pose: Pose, e: number, prey: Prey): Pose => {
  const [follow, back] = PUMMEL.AFTER;
  const end = EXEC.TICKS + follow;
  const w = e <= end ? 1 : 1 - ease(clamp((e - end) / back));
  if (w <= 0) {
    return pose;
  }
  const [yaw, f, r] = facing(pose.at, prey.feet);
  const turn = ease(clamp(e / PUMMEL.TURN)) * w;
  const q: Pose = { ...pose, yaw: pose.yaw + wrap(yaw - pose.yaw) * turn, rot: pose.rot.slice() };
  const [g0, c0, home, held, gone] = PUMMEL.GUT;
  const [from, raised, poised, smash] = PUMMEL.SMASH;
  // The chest turned behind each blow, the trunk bent into it, the hips down.
  const k = (a: number, b: number): [number, number][] => [
    [0, 0],
    [g0, -0.6 * a],
    [c0, -0.7 * a],
    [home, b],
    [held, b],
    [gone, 0],
    [from, 0],
    [raised, -a],
    [poised, -a],
    [smash, b],
    [end, 0.6 * b],
    [end + back, 0],
  ];
  const keyed = (a: number, b: number) =>
    along(
      k(a, b).map(([t, v], i) => [t, v, i == 3 || i == 9] as [number, number, boolean]),
      e,
      num,
    ) * w;
  const twist = keyed(PUMMEL.TWIST[0], PUMMEL.TWIST[1]);
  // Forward into the gut punch (BEND[0]), back as the fist is raised, forward into the smash.
  const first = (i: number) => (e < from ? PUMMEL.BEND[0] / PUMMEL.BEND[1] : 1) * i;
  const lean = (k: readonly (readonly number[])[]) =>
    along(
      k.map(([t, v]) => [t, v] as [number, number]),
      e,
      num,
    );
  const bend = first(keyed(PUMMEL.RISE, PUMMEL.BEND[1])) + lean(PUMMEL.LEAN) * w;
  const sink =
    Math.max(keyed(0, PUMMEL.SINK[1]), 0) * (e < from ? PUMMEL.SINK[0] / PUMMEL.SINK[1] : 1);
  const feet = solve(q);
  q.rot[J.SPINE] = mul(q.rot[J.SPINE], axis(X, -0.4 * bend));
  q.rot[J.CHEST] = mul(axis([0, 1, 0], twist), mul(q.rot[J.CHEST], axis(X, -0.6 * bend)));
  // The bound in over the dash (LEAP): its flight a parabola, the hips his own (not the gait's dash
  // crouch), each foot on its keys, the left knee ahead, the right folded behind.
  const { OFF, ON, TOP, WIDE } = PUMMEL.LEAP;
  const v = clamp((e - OFF) / (ON - OFF));
  q.at = [q.at[0], q.at[1] + TOP * 4 * v * (1 - v) * w, q.at[2]];
  const down = lean(PUMMEL.HIPS);
  q.hips = q.hips.map((h, i) => h * (1 - w) + (i == 1 ? -down * w - sink : 0)) as Vec3;
  for (const [side, thigh, keys] of [
    [-1, J.THIGH_L, PUMMEL.LEAD],
    [1, J.THIGH_R, PUMMEL.TRAIL],
  ] as const) {
    const [ahead, up] = along(
      keys.map(([t, a, u]) => [t, [a, u]] as [number, number[]]),
      e,
      (a, b, u) => [num(a[0], b[0], u), num(a[1], b[1], u)],
    );
    const own = off(q.at, r, f, side * WIDE, ahead, 0.06 + up);
    reach(q, solve(q), thigh, mix(feet.pos[thigh + 2], own, w), off([0, 0, 0], r, f, 0, 1, -0.4));
  }
  // Where the blows land on him: his belly and his head as drawn, else as a kneel would put them.
  const kn = kneeling(EXEC.TICKS - Math.min(e, EXEC.TICKS));
  const belly = off(
    prey.belly ?? off(prey.feet, r, f, 0, 0, 1.1 - EXECUTE.LOW * kn),
    r,
    f,
    0,
    -PUMMEL.BELLY,
    0,
  );
  const head = prey.head ?? off(prey.feet, r, f, 0, -0.15 * kn, 1.62 - EXECUTE.LOW * kn);
  const at = (p: readonly number[]) => off(pose.at, r, f, p[0], p[1], p[2]);
  const [guardR, guardL] = PUMMEL.GUARD.map(at);
  const fist = along<Vec3>(
    [
      [0, guardR],
      [g0, at(PUMMEL.COCKED)],
      [c0, at(PUMMEL.COCKED)],
      [home, belly, true],
      [held, belly],
      [gone, guardR],
      [from, guardR],
      [raised, at(PUMMEL.RAISED)],
      [poised, at(PUMMEL.RAISED)],
      [smash, off(head, r, f, 0, -PUMMEL.FACE[0], PUMMEL.FACE[1]), true],
      [end, at(PUMMEL.PAST)],
      [end + back, guardR],
    ],
    e,
    mix,
  );
  const [grab, holding] = PUMMEL.GRAB;
  const hand = along<Vec3>(
    [
      [0, guardL],
      [grab, guardL],
      [holding, off(head, r, f, 0, PUMMEL.NAPE[0], PUMMEL.NAPE[1])],
      [smash, off(head, r, f, 0, PUMMEL.NAPE[0], PUMMEL.NAPE[1])],
      [end, guardL],
    ],
    e,
    mix,
  );
  // The elbow down and out, raised and out over the shoulder for the punch down.
  const high = along<number>(
    [
      [0, 0],
      [from, 0],
      [raised, 1],
      [smash, 0.6],
      [end, 0],
    ],
    e,
    num,
  );
  limb(q, J.ARM_R, fist, off([0, 0, 0], r, f, 0.7, -0.4, 1.4 * high - 0.8), w);
  limb(q, J.ARM_L, hand, off([0, 0, 0], r, f, -0.7, -0.3, -0.8), w);
  return q;
};
