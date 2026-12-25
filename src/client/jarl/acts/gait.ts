// How the Jarl walks and stands (docs/JARL.md): a heavy lope, each foot kept where it came down, the
// hips over it, the trunk and what he holds after them; standing, his feet step round as he turns.
import type { PlayerState } from '../../../shared/types';
import { ease } from '../../shape/ease';
import { drift } from '../../dictator/acts/life';
import { plus } from '../../dictator/acts/body';
import type { Stance } from './body';
import { BONES, GAIT } from './data';

const TAU = 2 * Math.PI;
const frac = (v: number) => v - Math.floor(v);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A foot: where it is in the world, the way it points, how far through a step round it is (1: down). */
interface Print {
  x: number;
  z: number;
  yaw: number;
  from: [x: number, z: number, yaw: number];
  u: number;
}
export interface Walk {
  /** His stride, 0 to 1: the right foot comes down at 0. */
  phase: number;
  /** His pace, m/s, along his own right and back, smoothed. */
  v: [number, number];
  /** How much of him walks, 0 to 1. */
  on: number;
  at?: [x: number, z: number];
  /** Right, left. */
  feet: [Print, Print];
}
const print = (): Print => ({ x: 0, z: 0, yaw: 0, from: [0, 0, 0], u: 1 });
export const walk = (): Walk => ({ phase: 0, v: [0, 0], on: 0, feet: [print(), print()] });

/** The length of his stride at `v` m/s, and the share of it a foot is down. */
const strideOf = (v: number): [number, number] => {
  const S = GAIT.strides;
  const i = Math.max(1, S.findIndex(([at]) => at >= v) || 1);
  const n = v >= S[S.length - 1][0] ? S.length - 1 : i;
  const [[a, x], [b, y]] = [S[n - 1], S[n]];
  const long = x + ((y - x) * (Math.min(v, b) - a)) / (b - a);
  return [long, Math.min(GAIT.most, GAIT.reach / long)];
};

/** Where the feet of `s` stand in the world for `p`: [x, z, yaw]. */
const homeOf = (leg: number[], p: PlayerState): [number, number, number] => {
  const [sn, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return [p.x + cs * leg[0] + sn * leg[2], p.z - sn * leg[0] + cs * leg[2], p.yaw + leg[8]];
};

/** His walk `dt` seconds on: `loose` his feet are his own, else an act has them; `s` how he stands. */
export const walkOn = (w: Walk, p: PlayerState, dt: number, loose: boolean, s: Stance): void => {
  const first = !w.at;
  const [dx, dz] = w.at ? [p.x - w.at[0], p.z - w.at[1]] : [0, 0];
  w.at = [p.x, p.z];
  const far = Math.hypot(dx, dz);
  const sane = far < 0.6 && dt > 0;
  const [sn, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const now = sane ? [(cs * dx - sn * dz) / dt, (sn * dx + cs * dz) / dt] : w.v;
  const k = 1 - Math.exp(-dt * GAIT.takes);
  w.v = [w.v[0] + (now[0] - w.v[0]) * k, w.v[1] + (now[1] - w.v[1]) * k];
  const pace = Math.hypot(...w.v);
  const on = loose && p.ground && pace > 0.35 ? 1 : 0;
  if (on && !w.on) {
    // Off with the foot that is behind.
    w.phase = 0.55;
  }
  w.on += (on - w.on) * (1 - Math.exp(-dt * (on ? 11 : 8)));
  w.on = on || w.on > 0.02 ? w.on : 0;
  if (sane) {
    w.phase = frac(w.phase + far / strideOf(pace)[0]);
  }
  const legs = [s.legR, s.legL];
  w.feet.forEach((f, i) => {
    const home = homeOf(legs[i], p);
    if (!loose || on || first) {
      Object.assign(f, { x: home[0], z: home[1], yaw: home[2], u: 1 });
      return;
    }
    const off = Math.hypot(home[0] - f.x, home[1] - f.z) + 0.3 * Math.abs(wrap(home[2] - f.yaw));
    if (f.u >= 1 && off > GAIT.slack && w.feet[1 - i].u >= 1) {
      [f.u, f.from] = [0, [f.x, f.z, f.yaw]];
    }
    if (f.u < 1) {
      f.u = Math.min(1, f.u + dt / GAIT.step);
      const e = ease(f.u);
      f.x = f.from[0] + (home[0] - f.from[0]) * e;
      f.z = f.from[1] + (home[1] - f.from[1]) * e;
      f.yaw = f.from[2] + wrap(home[2] - f.from[2]) * e;
    }
  });
};

/** The leg of `u` through its own stride, going `dir` (his right, back) `long` a stride, down for `duty` of it. */
const stride = (
  sd: number,
  u: number,
  dir: number[],
  long: number,
  duty: number,
  k: number,
  uneven: number,
) => {
  const half = (long * duty) / 2;
  const [heel, ball] = [BONES.sole[0], BONES.sole[1]];
  let on: number;
  let tip: number;
  let up = 0;
  let toe = 0;
  if (u < duty) {
    const s = u / duty;
    on = half * (1 - 2 * s);
    // On the heel, flat, then up on the ball as he drives off it.
    const strike = -0.24 * k * (1 - ease(s / 0.2));
    const off = (0.25 + 0.55 * k) * ease((s - 0.52) / 0.48);
    tip = strike + off;
    const b = off;
    // The ball stays where it is as the heel comes up.
    on += -ball[2] * (1 - Math.cos(b)) - ball[1] * Math.sin(b);
    up = -ball[2] * Math.sin(b) - ball[1] * (Math.cos(b) - 1);
    toe = 0.75 * off;
    up += heel[2] * Math.sin(-strike) * 0.9;
  } else {
    const s = (u - duty) / (1 - duty);
    const b = 0.25 + 0.55 * k;
    const from = -half - ball[2] * (1 - Math.cos(b)) - ball[1] * Math.sin(b);
    const lift = -ball[2] * Math.sin(b) - ball[1] * (Math.cos(b) - 1);
    const e = s * s * (3 - 2 * s);
    // It leaves and comes down going back with the floor.
    const back = -0.55 * ((2 * half) / duty) * (1 - duty);
    on = from + (half - from) * e + back * (s * (1 - s) ** 2 - s * s * (1 - s));
    up =
      lift * (1 - s) ** 2 +
      heel[2] * Math.sin(0.24 * k) * 0.9 * s ** 3 +
      (0.1 + 0.26 * k) * uneven * Math.sin(Math.PI * s ** 0.8) ** 1.3;
    tip =
      b * (1 - ease(s / 0.55)) +
      0.35 * k * Math.sin(Math.PI * s) -
      0.24 * k * ease((s - 0.5) / 0.5);
    toe = 0.75 * b * (1 - ease(s / 0.3));
  }
  const apart = GAIT.apart + 0.09 * (1 - k);
  const x = sd * apart + dir[0] * on;
  const z = 0.03 + dir[1] * on;
  return [
    ...[x, 0.082 + up, z],
    ...[sd * (apart + 0.1), 0.75, z - 1.1],
    ...[tip, 0, sd * (-0.16 - 0.1 * (1 - k)), toe],
  ];
};

/** `s` as he stands and walks now: his feet, his hips over them, his trunk and his arms after them; `T` his own clock. */
export const walking = (s: Stance, w: Walk, p: PlayerState, T: number): Stance => {
  const pace = Math.hypot(...w.v);
  const k = Math.min(1, pace / GAIT.full) * w.on;
  const o = { ...s };
  const [sn, cs] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const dir = pace > 0.05 ? [w.v[0] / pace, w.v[1] / pace] : [0, -1];
  // `on` runs ahead along his way, which is -z for a step ahead.
  const [long, duty] = strideOf(pace);
  (['legR', 'legL'] as const).forEach((leg, i) => {
    const f = w.feet[i];
    const [dx, dz] = [f.x - p.x, f.z - p.z];
    const still = s[leg].slice();
    [still[0], still[2]] = [cs * dx - sn * dz, sn * dx + cs * dz];
    still[1] += 0.12 * Math.sin(Math.PI * f.u) ** 2 * (f.u < 1 ? 1 : 0);
    still[6] += 0.3 * Math.sin(Math.PI * f.u) * (f.u < 1 ? 1 : 0);
    still[8] = wrap(f.yaw - p.yaw);
    if (!w.on) {
      o[leg] = still;
      return;
    }
    const uneven = 1 + 0.16 * drift(T, 300 + i, 1.1) + (i ? -0.07 : 0.07);
    const go = stride(i ? -1 : 1, frac(w.phase + i * 0.5), dir, long, duty, k, uneven);
    o[leg] = go.map((v, n) => still[n] + (v - still[n]) * w.on);
  });
  if (!w.on) {
    return o;
  }
  const at = (late: number, mult = 1) => TAU * mult * (w.phase - late);
  const mid = duty / 2;
  const on = w.on * (0.45 + 0.55 * k);
  const A = (c: number) => on * (1 + 0.22 * drift(T, 310 + c, 0.9));
  /** The jolt of each foot coming down, `late` seconds of stride after it. */
  const jolt = (late: number) => {
    const u = frac(2 * (w.phase - late));
    const heavy = frac(w.phase - late) < 0.5 ? 1.15 : 0.88;
    return heavy * Math.min(1, u / 0.08) * Math.exp(-5 * u) * Math.cos(TAU * 1.1 * u);
  };
  const S = (late: number) => Math.cos(at(mid + late));
  const C = (late: number) => Math.cos(at(late));
  const up = (late: number) =>
    Math.cos(at(mid + late, 2)) + 0.3 * Math.cos(at(mid + late + 0.05, 4));
  const lean = 1 - Math.max(0, w.v[1] / GAIT.full);
  const side = w.v[0] / GAIT.full;
  const swing = s.axe[0] > 0.5 ? 0.35 : 1;
  const arm = (sd: number, late: number) => [
    A(20 + sd) * (0.02 * S(late) - 0.05 * sd * swing * Math.max(0, sd * C(late))),
    A(22 + sd) * (0.045 * up(late + 0.05) * -1 + 0.05 * swing * sd * -C(late) * 0.6),
    A(24 + sd) * (0.27 * swing * sd * C(late) - 0.03 * jolt(late)),
  ];
  return plus(o, {
    hips: [
      A(1) * GAIT.sway * S(0),
      -w.on * k * GAIT.low - A(2) * GAIT.heave * up(0),
      -0.05 * k * w.on * lean + A(3) * 0.02 * C(0.1),
    ],
    pelvis: [
      0.09 * k * lean * w.on + A(4) * 0.03 * jolt(0.02),
      A(5) * 0.15 * C(0.02),
      A(6) * 0.055 * S(0.02) - 0.08 * side,
    ],
    spine: [
      0.07 * k * lean * w.on + A(7) * 0.045 * jolt(0.05),
      A(8) * -0.12 * C(0.06),
      A(9) * -0.05 * S(0.07) - 0.05 * side,
    ],
    chest: [
      0.03 * k * w.on + A(10) * 0.06 * jolt(0.08),
      A(11) * -0.17 * C(0.1),
      A(12) * -0.05 * S(0.13),
    ],
    neck: [A(13) * 0.05 * jolt(0.12), A(14) * 0.08 * C(0.14), A(15) * 0.03 * S(0.16)],
    head: [
      -0.14 * k * lean * w.on + A(16) * 0.07 * jolt(0.16),
      A(17) * 0.07 * C(0.18),
      A(18) * 0.035 * S(0.22),
    ],
    clavR: [A(19) * -0.05 * up(0.08), A(20) * -0.1 * C(0.08)],
    clavL: [A(21) * -0.05 * up(0.1), A(22) * 0.1 * C(0.1)],
    armR: arm(1, 0.07),
    armL: arm(-1, 0.1),
  });
};
