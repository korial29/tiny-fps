// The feet kept over the floor, last of all the gait's pose (the user, 2026-12-08: the feet went
// into the floor after a vault, a slide, a climb and a jump). The clips laid over the stride at
// the end of build() (a jump's, a landing's, a vault's, the slide's and the climb's rows) turn the
// legs by their own keys, not by where the floor is, so a pelvis they take low or a foot they
// leave pointed down sank the sole. Each foot whose sole is under the top under it is brought onto
// it: the foot turned up toward flat first (a foot that comes down on its ball rolls onto its
// heel), then its toes, then the leg folded to lift the ankle, the knee kept on its side; the
// ankle, the toes and the hip within a man's range, and what the hip cannot fold lifts the body.
// The top is looked for in the world under each foot, so a foot nearing it in the air or past a
// vault's far face is held too, with no jump as the mode changes. Visual only: nothing here feeds
// the simulation.
import { MODE } from '../../shared/types';
import { ray } from '../../shared/world';
import { reach } from '../body/reach';
import { add, cross, dot, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, solveOnly, turn } from '../rig';
import type { Quat } from '../rig';
import { span } from '../shape/ease';
import { ANKLE_UP, BALL, DEEP, HEEL, HIP_UP, PROBE, ROUNDS, TIP, TOE_UP } from './data/floor';
import { ease, inv } from './maths';
import { W } from './constants';
import { MOVES } from './moves';
import type { State } from './state';

type Solved = ReturnType<typeof solveOnly>;

/** Where a hand or a foot holds a wall, the body hangs or swims or sits: no floor under the feet. */
const OFF: number[] = [
  MODE.HANG,
  MODE.WALLRUN,
  MODE.CLING,
  MODE.TOW,
  MODE.DANGLE,
  MODE.SWIM,
  MODE.RIDE,
];
const DOWN: Vec3 = [0, -1, 0];
const X: Vec3 = [1, 0, 0];
const IDENT: Quat = [0, 0, 0, 1];
/** The joints the floor reads: the pelvis and the legs, each after its parent. */
const BONES = [
  J.PELVIS,
  J.THIGH_L,
  J.SHIN_L,
  J.FOOT_L,
  J.TOE_L,
  J.THIGH_R,
  J.SHIN_R,
  J.FOOT_R,
  J.TOE_R,
];
const solve = (me: State) => solveOnly(me.out, BONES);
const LEGS = [
  [J.THIGH_L, J.FOOT_L, J.TOE_L],
  [J.THIGH_R, J.FOOT_R, J.TOE_R],
] as const;

/** The top the feet would stand on under (x, z), -Infinity where there is none near the feet. */
const topAt = (me: State, x: number, z: number): number => {
  const { y } = me.q;
  if (me.world) {
    const far = PROBE[0] + PROBE[1];
    const d = ray(me.world, [x, y + PROBE[0], z], DOWN, far);
    return d > 0 && d < far ? y + PROBE[0] - d : -Infinity;
  }
  return me.floor?.(x, z) ?? y;
};

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The least turn (radians) about the unit axis `a` that raises the offset `r` by `d` (as far as it can). */
export const raise = (r: Vec3, a: Vec3, d: number): number => {
  const ra = dot(r, a);
  const p: Vec3 = [r[0] - a[0] * ra, r[1] - a[1] * ra, r[2] - a[2] * ra];
  // Turned by t, p goes to p cos t + (a x p) sin t: its height to A cos t + B sin t.
  const [A, B] = [p[1], cross(a, p)[1]];
  const R = Math.hypot(A, B);
  if (R < 1e-6) {
    return 0;
  }
  const phi = Math.atan2(B, A);
  const c = Math.acos(Math.max(-1, Math.min(1, (A + d) / R)));
  const [t1, t2] = [wrap(phi - c), wrap(phi + c)];
  return Math.abs(t1) < Math.abs(t2) ? t1 : t2;
};

/** The height of the point `o` in the frame of the joint `j` of `s` (turn()'s, for y alone). */
const yAt = (s: Solved, j: number, [x, y, z]: readonly number[]): number => {
  const [qx, qy, qz, qw] = s.rot[j];
  const [tx, ty, tz] = [2 * (qy * z - qz * y), 2 * (qz * x - qx * z), 2 * (qx * y - qy * x)];
  return s.pos[j][1] + y + qw * ty + qz * tx - qx * tz;
};

/** The point `o` in the frame of the joint `j` of the solved pose `s`, in the world. */
const at = (s: Solved, j: number, o: readonly number[]): Vec3 =>
  add(s.pos[j], turn(s.rot[j], o as Vec3));

/** The share (0 to 1) of the turn `t` that keeps `ok`, by halves: all of it when it does. */
const capped = (t: number, ok: (t: number) => boolean): number => {
  if (ok(t)) {
    return 1;
  }
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 8; i++) {
    const m = (lo + hi) / 2;
    [lo, hi] = ok(t * m) ? [m, hi] : [lo, m];
  }
  return lo;
};

/** The pitch (radians, up positive) of the offset `o` turned by the local turn `q`. */
const pitch = (q: Quat, o: readonly number[]): number => {
  const d = turn(q, o as Vec3);
  return Math.atan2(d[1], -d[2]);
};

/** The hip's flexion (radians, the knee forward positive) of the thigh's local turn `q`. */
const flexion = (me: State, q: Quat, knee: number): number => {
  const d = turn(q, me.REST[knee]);
  return Math.atan2(-d[2], -d[1]);
};

/**
 * The ankle of the leg from `thigh` up by `lift`, the leg folded the way it bends, its foot kept
 * as it was in the world, then back inside the ankle's bend (ANKLE_UP); no further than the hip
 * flexes (HIP_UP, or as it was). The share it could not take, metres.
 */
const fold = (me: State, thigh: number, lift: number): number => {
  const { rot } = me.out;
  const s = solve(me);
  // Bent the way it is: the pole from the middle of the leg out through the knee.
  const [hip, knee, ankle] = [s.pos[thigh], s.pos[thigh + 1], s.pos[thigh + 2]];
  const out = sub(knee, add(hip, ankle).map(v => v / 2) as Vec3);
  const pole = Math.hypot(...out) > 1e-3 ? out : turn(s.rot[J.PELVIS], [0, 0, -1]);
  const was = [rot[thigh], rot[thigh + 1]];
  const most = Math.max(HIP_UP, flexion(me, rot[thigh], thigh + 1));
  const c = capped(lift, d => {
    reach(me.out, s, thigh, add(ankle, [0, d, 0]), pole);
    return flexion(me, rot[thigh], thigh + 1) <= most;
  });
  [rot[thigh], rot[thigh + 1]] = was;
  reach(me.out, s, thigh, add(ankle, [0, lift * c, 0]), pole, true);
  // Kept flat as the shin leans over it, the foot may come up past the ankle's bend.
  const foot = thigh + 2;
  const e = pitch(rot[foot], me.REST[foot + 1]) - pitch(IDENT, me.REST[foot + 1]);
  if (e > ANKLE_UP[1]) {
    rot[foot] = mul(axis(X, ANKLE_UP[1] - e), rot[foot]);
  }
  return lift * (1 - c);
};

/**
 * Whether anything was laid over the stride's legs this frame: a move's row, a jump's, a
 * landing's or a vault's clip (or the vault's sink going), a fall. The stride's own legs reach
 * the feet update() set on the floor, which holds them already: they are not read again, which
 * keeps a run's frame as cheap as it was.
 */
const laid = (me: State): boolean => {
  if (me.leap.w > 0.002 || me.land.kind || me.vault.on || me.vault.sink.s > 1e-3 || me.how) {
    return true;
  }
  for (let k = 0; k < MOVES.length; k++) {
    if (me.sp[W + 2 * k] > 0.002) {
      return true;
    }
  }
  return false;
};

/**
 * Lays the floor under the feet of the pose build() made, after every clip: each foot turned up
 * toward flat, its toes up, the leg folded, for a few rounds (a fold turns the foot down with the
 * shin); what the hips cannot fold lifts the whole body.
 */
export const floorPose = (me: State) => {
  const p = me.q;
  if (OFF.includes(p.mode) || p.down || me.how || !laid(me)) {
    return;
  }
  const { rot } = me.out;
  let s = solve(me);
  let body = 0;
  for (const [thigh, foot, toe] of LEGS) {
    const [x, , z] = s.pos[foot];
    const g = topAt(me, x, z);
    const low = () => Math.min(yAt(s, foot, HEEL), yAt(s, foot, BALL), yAt(s, toe, TIP));
    // Under a top by more than DEEP, the foot is against its face, not on it.
    const k = 1 - ease(span(g - low(), DEEP[0], DEEP[1]));
    let left = 0;
    for (let round = 0; round < ROUNDS && g - low() > 1e-4 && k > 0; round++) {
      // The front of the foot: the ball, or the toes' tip where they are still lower.
      const [heel, ball, end] = [yAt(s, foot, HEEL), yAt(s, foot, BALL), at(s, toe, TIP)];
      const front = Math.min(ball, end[1]);
      if (front < heel && front < g) {
        // The foot up: as far as its front is under, no further than flat, nor than the ankle bends.
        const side = turn(s.rot[foot], [1, 0, 0]);
        const sole = turn(s.rot[foot], [BALL[0] - HEEL[0], BALL[1] - HEEL[1], BALL[2] - HEEL[2]]);
        const r = ball < end[1] ? turn(s.rot[foot], [...BALL]) : sub(end, s.pos[foot]);
        const [onto, flat] = [raise(r, side, g - front), raise(sole, side, -sole[1])];
        const t = (Math.abs(onto) < Math.abs(flat) ? onto : flat) * k;
        const rest = pitch(IDENT, me.REST[toe]);
        const local = (a: number) => mul(inv(s.rot[foot - 1]), mul(axis(side, a), s.rot[foot]));
        const c = capped(t, a => {
          const e = pitch(local(a), me.REST[toe]) - rest;
          return e < ANKLE_UP[1] && e > ANKLE_UP[0];
        });
        rot[foot] = local(t * c);
        s = solve(me);
      }
      const tip = at(s, toe, TIP);
      if (tip[1] < g) {
        // The toes up onto the top, no further than they bend.
        const side = turn(s.rot[toe], [1, 0, 0]);
        const t = raise(sub(tip, s.pos[toe]), side, (g - tip[1]) * k);
        const local = (a: number) => mul(inv(s.rot[foot]), mul(axis(side, a), s.rot[toe]));
        const c = capped(t, a => {
          const e = pitch(local(a), [0, 0, -1]);
          return e < TOE_UP[1] && e > TOE_UP[0];
        });
        rot[toe] = local(t * c);
        s = solve(me);
      }
      const lift = (g - low()) * k - left;
      if (lift > 1e-4) {
        left += fold(me, thigh, lift);
        s = solve(me);
      }
    }
    body = Math.max(body, left);
  }
  // Not while the hands hold a lip (a hang, a climb): the body hangs from them, the arms straight.
  if (p.mode != MODE.CLIMB) {
    me.out.hips[1] += body;
  }
};
