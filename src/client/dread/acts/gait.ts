// How the Dreadnought stands on its feet (docs/DREADNOUGHT.md): each stays where it came down, in the world,
// till it steps; its legs walk round under the ring its hull turns on. Every foot that lands is told, for the
// weight that comes down with it (deed.ts).
import type { PlayerState } from '../../../shared/types';
import { drift } from '../../dictator/acts/life';
import { ease } from '../../shape/ease';
import { LIMP } from '../data/pace';
import { FOOT, GAIT } from './data';

/** A foot: under its ankle, in the world, and the way it points; `u`, how far through its step it is (1: down), out of `T` seconds. */
export interface Print {
  x: number;
  z: number;
  yaw: number;
  from: [x: number, z: number, yaw: number];
  u: number;
  T: number;
  /** Its height over the floor and its tilt (toes up), radians. */
  up: number;
  tip: number;
  /** How high this step goes, against the others. */
  tall: number;
}
export interface Walk {
  at?: [x: number, z: number];
  /** Its speed in the world, m/s, smoothed, and what it gains, m/s a second, along its way. */
  v: [x: number, z: number];
  gain: number;
  /** The way its legs face, radians. */
  way: number;
  feet: [Print, Print];
  /** The foot that steps next, the seconds since the last left the floor, and the steps made. */
  next: number;
  since: number;
  n: number;
}
const print = (): Print => ({
  ...{ x: 0, z: 0, yaw: 0, from: [0, 0, 0], u: 1, T: 1, up: 0, tip: 0, tall: 1 },
});
export const walk = (): Walk => ({
  ...{ v: [0, 0], gain: 0, way: 0, feet: [print(), print()], next: 0, since: 9, n: 0 },
});

export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** Where a foot is as it stands, to its right and back, from between them: right, then left. */
const HOME = [
  [0.62, -0.02],
  [-0.62, -0.02],
] as const;

/** Off them when no act wants them elsewhere: the right one back, the left one ahead. */
const AT_EASE = [
  [0.03, 0.13],
  [-0.02, -0.11],
] as const;

/** The number of `keys` at the speed `v`, between the two either side of it. */
const along = (keys: readonly (readonly number[])[], v: number): number => {
  const n = keys.findIndex(([at]) => at > v);
  if (n < 1) {
    return keys[n ? keys.length - 1 : 0][1];
  }
  const [[a, x], [b, y]] = [keys[n - 1], keys[n]];
  return x + ((y - x) * (v - a)) / (b - a);
};

/** What an act wants of its feet: where each stands off its place (to its right, back), a foot held up by the act, how quick their steps are (1: its own). */
export interface Feet {
  off?: readonly (readonly [number, number])[];
  /** The foot (0 its right), how high, how far ahead, its toes up (radians), how far to its right: it comes down where it left. */
  raise?: readonly [foot: number, up: number, ahead: number, tip: number, aside: number];
  brisk?: number;
  /** They stay where they are. */
  stay?: boolean;
}

/** A foot that came down: which, and how hard (1: a step at a walk). */
export type Landed = [foot: number, force: number];

/** From `a` to `b`, `u` of the way, leaving and coming at the speed `m` (a whole step long). */
const swung = (a: number, b: number, m: number, u: number): number =>
  a + (b - a) * u * u * (3 - 2 * u) + m * (u * (1 - u) ** 2 - u * u * (1 - u));

/** Its feet `dt` seconds on under `p`, whose look is `yaw`; `limp` 0 to 1. */
export const walkOn = (
  w: Walk,
  p: PlayerState,
  dt: number,
  limp: number,
  { off, raise, brisk = 1, stay }: Feet,
): Landed[] => {
  const landed: Landed[] = [];
  const first = !w.at;
  const [dx, dz] = w.at ? [p.x - w.at[0], p.z - w.at[1]] : [0, 0];
  w.at = [p.x, p.z];
  const jump = Math.hypot(dx, dz) > 1.2;
  if (dt > 0 && !jump) {
    const k = 1 - Math.exp(-dt * 14);
    const was = Math.hypot(...w.v);
    w.v = [w.v[0] + (dx / dt - w.v[0]) * k, w.v[1] + (dz / dt - w.v[1]) * k];
    const g = (Math.hypot(...w.v) - was) / dt;
    w.gain += (g - w.gain) * (1 - Math.exp(-dt * 9));
  }
  const v = Math.hypot(...w.v);
  const home = (i: number, yaw: number, late: number): [number, number] => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const x = HOME[i][0] + (off ?? AT_EASE)[i][0];
    const z = HOME[i][1] + (off ?? AT_EASE)[i][1];
    return [p.x + w.v[0] * late + c * x + s * z, p.z + w.v[1] * late - s * x + c * z];
  };
  if (first || jump) {
    w.way = p.yaw;
    w.feet.forEach((f, i) => {
      const [x, z] = home(i, p.yaw, 0);
      Object.assign(f, { x, z, yaw: p.yaw, u: 1, up: 0, tip: 0 });
    });
    return landed;
  }
  w.since += dt;
  const moving = v > 0.35;
  // CORE drags its left foot: that step is quick and short, the other one long.
  const lame = (i: number, a: number, b: number) => 1 + limp * ((i ? b : a) - 1);
  const uneven = 1 + 0.09 * drift(w.n * 1.37, 41, 1);
  const every = moving
    ? (along(GAIT.strides, v) / v) * lame(1 - w.next, LIMP.long, 2 - LIMP.long) * uneven
    : GAIT.every / brisk;
  const errs = w.feet.map((f, i) => {
    const [x, z] = home(i, p.yaw, 0);
    return (
      Math.hypot(x - f.x, z - f.z) / (GAIT.slack / brisk ** 2) +
      Math.abs(wrap(p.yaw - f.yaw)) / GAIT.turned
    );
  });
  const down = w.feet.every(f => f.u >= 1);
  const need = !stay && !raise && (moving || errs.some(e => e > 1));
  // One left too far behind goes at once.
  const late = w.feet.map(f =>
    moving && f.u >= 1 ? ((p.x - f.x) * w.v[0] + (p.z - f.z) * w.v[1]) / v : 0,
  );
  const drags = Math.max(...late) > GAIT.reach && w.since > 0.05;
  if (need && ((w.since >= every && (moving || down)) || drags)) {
    // Off with the foot that is furthest off its place; then one after the other.
    let i = w.next;
    if (drags) {
      i = late[0] > late[1] ? 0 : 1;
    } else if (w.since > 2.2 * every || !moving) {
      i = errs[0] >= errs[1] * (w.next ? 1.25 : 0.8) ? 0 : 1;
    }
    const f = w.feet[i];
    if (f.u >= 1) {
      f.T = moving
        ? every * along(GAIT.air, v) * lame(i, 1, LIMP.short)
        : (GAIT.step / brisk) * uneven;
      [f.u, f.from] = [0, [f.x - p.x, f.z - p.z, f.yaw]];
      f.tall = (1 + 0.16 * drift(w.n * 2.1, 42, 1)) * lame(i, 1, LIMP.low);
      [w.next, w.since] = [1 - i, 0];
      w.n++;
    }
  }
  const high = along(GAIT.up, v);
  w.feet.forEach((f, i) => {
    if (f.u < 1) {
      const other = w.feet[1 - i];
      const rest = f.T * (1 - f.u);
      f.u = Math.min(1, f.u + dt / f.T);
      // It turns past the other foot by what the hips give.
      const most = GAIT.apart;
      const to = other.yaw + Math.max(-most, Math.min(most, wrap(p.yaw - other.yaw)));
      // Down half a stance ahead of where it will be under the hip.
      const stance = moving ? along(GAIT.strides, v) / v - f.T / 2 : 0;
      const [x, z] = home(i, to, rest + stance * lame(i, 1, LIMP.short));
      const e = ease(f.u);
      // Off the floor and onto it again it goes back with it, from where it stood under the body.
      const [ax, az] = [x - rest * w.v[0] - p.x, z - rest * w.v[1] - p.z];
      const drag = -GAIT.drag * f.T;
      f.x = p.x + swung(f.from[0], ax, drag * w.v[0], f.u);
      f.z = p.z + swung(f.from[1], az, drag * w.v[1], f.u);
      f.yaw = f.from[2] + wrap(to - f.from[2]) * e;
      // Up late off its toes, over, down flat and hard.
      const u = f.u;
      const far = Math.min(1, Math.hypot(ax - f.from[0], az - f.from[1]) / 0.8);
      f.up = u >= 1 ? 0 : high * f.tall * Math.sin(Math.PI * u ** 0.8) ** 1.1;
      f.tip =
        u >= 1
          ? 0
          : far *
            (-0.5 * Math.sin(Math.PI * Math.min(1, u / 0.55)) +
              0.24 * Math.sin(Math.PI * Math.max(0, (u - 0.45) / 0.55)));
      if (u >= 1) {
        landed.push([i, (0.55 + 0.45 * Math.min(1.7, v / 2.5)) * f.tall]);
      }
    }
  });
  // Its legs face between its feet.
  const [r, l] = w.feet;
  w.way = r.yaw + wrap(l.yaw - r.yaw) / 2;
  return landed;
};

/** Where the ankle of a foot is, over the floor and back from where it is flat, tipped by `tip` on its toes or its heel, which stay where they are. */
export const ankleOf = (up: number, tip: number): [up: number, back: number] => {
  const far = tip < 0 ? FOOT.toe : -FOOT.heel;
  const [s, c] = [Math.sin(tip), Math.cos(tip)];
  return [up + FOOT.ankle * c - far * s, FOOT.ankle * s + far * (c - 1)];
};
