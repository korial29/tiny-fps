import { EXEC } from '../../../shared/constants/health';
import { reach } from '../../body/reach';
import { mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, slerp, solve } from '../../rig';
import type { Pose } from '../../rig';
import { spine } from './back';
import type { Spine } from './back';
import { EXECUTE, PUMMEL } from './constants';
import { drift, swell } from './flex';
import { along, clamp, ease, facing, length, limb, num, off, wrap, X } from './helpers';
import { kneeling } from './prey';
import { hands, nodding, STRIDE, weighing } from './sway';

/** A fists' execution's killer, in its lock: his blows are drawn (pummel()), no weapon in hand. */
export const pummeling = (p: { exec?: number; lock?: number; wield?: boolean }): boolean =>
  p.exec === EXEC.KILLER && !!p.lock && !p.wield;

/** The victim of a fists' execution as the killer last saw him: his feet, and his belly and head when drawn. */
export interface Prey {
  feet: Vec3;
  belly?: Vec3;
  head?: Vec3;
}

const Y: Vec3 = [0, 1, 0];
const [g0, c0, home, held, gone] = PUMMEL.GUT;
const [from, raised, poised, smash] = PUMMEL.SMASH;
const [follow, back] = PUMMEL.AFTER;
const end = EXEC.TICKS + follow;

/**
 * His back through it: rounded for the push off and as the landing folds him, opened to the right
 * over the cocked fist, rounded behind the punch; arched and bent away from the raised fist, then
 * whipped round over it as it falls.
 */
const BACK: Spine = [
  [0, 0, 0],
  [3, 0.35, 0],
  [10, -0.4, 0.05],
  [17, 0, 0],
  [23, 0.4, -0.1],
  [29, -0.05, -0.36],
  [home, 0.4, 0.08],
  [home + 4, 0.75, 0.15],
  [held, 0.5, 0.1],
  [52, 0.05, 0],
  [60, 0.3, 0.12],
  [66, -0.1, 0.2],
  [raised, -0.55, 0.36],
  [poised, -0.62, 0.4],
  [smash, 0.6, -0.15, true],
  [smash + 5, 0.85, -0.25],
  [smash + 15, 0.4, -0.1],
  [end + back - 3, 0, 0],
];

/** His right shoulder as the gut punch lands: across, ahead and up from his feet. */
const PUNCH = [0.138, 0.207, 1.304];

/** What the chest's turn, the trunk's bend and the hips' sink go through: `a` in the wind-ups, `b` on the blows. */
const keyed = (a: number, b: number, e: number) =>
  along<number>(
    [
      [0, 0],
      [g0, -0.6 * a],
      [c0, -0.7 * a],
      [home, b, true],
      [held, b],
      [gone, 0],
      [from, 0],
      [raised, -a],
      [poised, -a],
      [smash, b, true],
      [end, 0.6 * b],
      [end + back, 0],
    ],
    e,
    num,
  );
const lean = (k: [number, number][], e: number) => along(k, e, num);
const paired = (k: readonly (readonly number[])[]) => k.map(([t, v]) => [t, v] as [number, number]);
const [LEAN, HIPS] = [paired(PUMMEL.LEAN), paired(PUMMEL.HIPS)];
/** The feet's keys: ahead and up, by tick. */
const strides = (k: readonly (readonly number[])[]) =>
  k.map(([t, a, h]) => [t, [a, h]] as [number, number[]]);
const LEGS: [number, number, [number, number[]][]][] = [
  [-1, J.THIGH_L, strides(PUMMEL.LEAD)],
  [1, J.THIGH_R, strides(PUMMEL.TRAIL)],
];
/** The trunk's bend on tick `e`: into the gut punch (BEND[0]), back as the fist is raised, into the smash; the bound's lean. */
const bending = (e: number) =>
  (e < from ? PUMMEL.BEND[0] / PUMMEL.BEND[1] : 1) * keyed(PUMMEL.RISE, PUMMEL.BEND[1], e) +
  lean(LEAN, e);

/**
 * The killer's `pose` in the fists' execution `e` ticks into its lock (past EXEC.TICKS after the
 * kill, a fraction between ticks), on `prey`: turned to him, the blows of PUMMEL, his feet where
 * they were. The hips go first, then the chest, the arm and the head, and his own small motions
 * (sway.ts) go over it. Faded out over the end of AFTER, a foot at a time.
 */
export const pummel = (pose: Pose, e: number, prey: Prey, v = 0): Pose => {
  const w = e <= end ? 1 : 1 - ease(clamp((e - end) / back));
  if (w <= 0) {
    return pose;
  }
  const [yaw, f, r] = facing(pose.at, prey.feet);
  const turn = ease(clamp(e / PUMMEL.TURN)) * w;
  const q: Pose = { ...pose, yaw: pose.yaw + wrap(yaw - pose.yaw) * turn, rot: pose.rot.slice() };
  // The chest turned behind each blow, its hips some ticks before it, the head kept on his victim.
  const [lead, twist, late] = [3, 0, -1].map(d => keyed(...PUMMEL.TWIST, e + d) * w);
  const [low, bend, after] = [2, 0, -1].map(d => bending(e + d) * w);
  const sink =
    Math.max(keyed(0, PUMMEL.SINK[1], e + 1), 0) *
    w *
    (e < from ? PUMMEL.SINK[0] / PUMMEL.SINK[1] : 1);
  const feet = solve(q);
  const own = weighing(e, v);
  q.rot[J.PELVIS] = mul(axis(Y, 0.35 * lead), q.rot[J.PELVIS]);
  q.rot[J.SPINE] = mul(
    q.rot[J.SPINE],
    mul(axis([0, 0, 1], own.tip * w), axis(X, -0.4 * low - own.bend * w)),
  );
  q.rot[J.CHEST] = mul(
    axis(Y, 0.75 * twist + own.twist * w),
    mul(q.rot[J.CHEST], axis(X, -0.6 * bend - own.bend * w)),
  );
  q.rot[J.NECK] = mul(
    axis(Y, -0.8 * late),
    mul(
      q.rot[J.NECK],
      mul(axis([0, 0, 1], -0.7 * own.tip * w), axis(X, 0.35 * after + nodding(e, v) * w)),
    ),
  );
  // The bound in over the dash (LEAP): its flight a parabola, the hips his own (not the gait's dash
  // crouch), each foot on its keys, the left knee ahead, the right folded behind.
  const { OFF, ON, TOP, WIDE } = PUMMEL.LEAP;
  const u = clamp((e - OFF) / (ON - OFF));
  const fly = TOP * 4 * u * (1 - u) * w;
  q.at = [q.at[0], q.at[1] + fly, q.at[2]];
  const down = lean(HIPS, e) + own.dip;
  const hips = [own.side, -down, -own.on];
  q.hips = q.hips.map((h, i) => h * (1 - w) + hips[i] * w - (i == 1 ? sink : 0)) as Vec3;
  const s = solve(q);
  for (const [side, thigh, keys] of LEGS) {
    const [ahead, up] = along(keys, e, (a, b, x) => [num(a[0], b[0], x), num(a[1], b[1], x)]);
    // After the kill each foot steps back under him in its turn: none slides.
    const [t0, t1] = STRIDE[side > 0 ? 1 : 0];
    const gone = ease(clamp((e - t0) / (t1 - t0)));
    const on = off(q.at, r, f, side * WIDE, ahead, 0.06 + up);
    const to = off(mix(on, feet.pos[thigh + 2], gone), r, f, 0, 0, 0.28 * gone * (1 - gone));
    // The sole flat on the floor, its toes down as it is lifted behind him.
    const sole = mul(axis(Y, q.yaw - 0.16 * side), axis(X, -2.2 * Math.max(up - 0.02, 0)));
    s.rot[thigh + 2] = slerp(sole, feet.rot[thigh + 2], gone);
    reach(q, s, thigh, to, off([0, 0, 0], r, f, 0, 1, -0.4), true);
  }
  // His guard goes up and down with his chest.
  const at = (p: readonly number[], k = 0) =>
    off(pose.at, r, f, p[0], p[1], p[2] + k * (0.8 * fly - 0.7 * down - 0.3 * sink));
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
  // It lands at the end of his arm, from where his shoulder is as he leans into it: his back carries
  // it on into the belly after that, not further at once.
  const [root, arm] = [at(PUNCH), 0.546 + 0.1 * ease(clamp((e - home) / (held - home)))];
  const short = Math.min(arm / length(sub(belly, root)), 1);
  const hit = mix(root, belly, short);
  const head = prey.head ?? off(prey.feet, r, f, 0, -0.15 * kn, 1.62 - EXECUTE.LOW * kn);
  const [guardR, guardL] = PUMMEL.GUARD.map(p => at(p, 1));
  const fist = along<Vec3>(
    [
      [0, guardR],
      [g0, at(PUMMEL.COCKED)],
      [c0, at(PUMMEL.COCKED)],
      [home, hit, true],
      [held, hit],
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
  const nape = off(head, r, f, 0, PUMMEL.NAPE[0], PUMMEL.NAPE[1]);
  const hand = along<Vec3>(
    [
      [0, guardL],
      [grab, guardL],
      [holding, nape],
      [smash, nape],
      [end + 6, guardL],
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
  const [offR, offL] = hands(e, v);
  // The elbow gives as the fist stops.
  const give = 0.5 * swell(e, home, home + 3, home + 4, held + 4);
  limb(
    q,
    J.ARM_R,
    off(fist, r, f, ...offR),
    off([0, 0, 0], r, f, 0.7 + give, -0.4, 1.4 * high - 0.8),
    w,
    s,
  );
  limb(q, J.ARM_L, off(hand, r, f, ...offL), off([0, 0, 0], r, f, -0.7, -0.3, -0.8), w, s);
  const breath = 0.07 * drift(e, v, 8) * swell(e, held, 56, smash - 8, smash - 1);
  return spine(q, BACK, e, w, { breath, raise: true });
};
