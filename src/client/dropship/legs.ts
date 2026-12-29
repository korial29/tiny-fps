// How a ship's four landing legs unfold, take the ground and fold away, for whatever draws them: three pieces a leg
// (thigh, shin, foot), each built about its own joint as it stands on the right, turning about the ship's length. The
// left's are the right's turned about, so a piece is alike before and behind. All of it a pure function of the moment
// (Gear): whoever comes late finds the same legs.
import type { Vec3 } from '../mesh';
import { basis } from '../mesh';
import { back, ease, span } from '../shape/ease';
import { GROUND, TUCK } from './data';
import type { Axes } from './parts';

/** A leg's joints on the right, stood: (x, y); the hips' z, before (-) and behind (+). */
export interface Joints {
  readonly hip: readonly [number, number];
  readonly knee: readonly [number, number];
  readonly ankle: readonly [number, number];
  readonly z: number;
}
/** One number a leg: right front, right rear, left front, left rear. */
export type Four = readonly [number, number, number, number];
/** How a ship's legs go one way: all of it in shares of the time they have. */
export interface Swing {
  /** When each leg starts, and how long its first joint takes. */
  from: Four;
  long: Four;
  /** How much later its other joint starts and ends: the shin after the thigh as they unfold, the thigh as they fold. */
  lag: readonly [number, number];
  /** How much it slows half way (0 to 1), or below 0 snaps through it. */
  hitch: number;
}
/** A ship's legs' own way to move, by its weight. */
export interface Temper {
  out: Swing;
  fold: Swing;
  /** How far the thigh and the shin go past their locks before they settle (shape/ease.ts back()). */
  over: readonly [number, number];
  /** How far a foot trails about its ankle half way, radians. */
  trail: number;
  /** How far each foot hangs under where it stands with no weight on it, metres: no two take the ground at once. */
  hang: Four;
}
/** What a ship has for legs: its joints, their temper, and its thigh, shin and foot, each about its hip, its knee and its ankle. */
export interface Legs<T = number[]> {
  joints: Joints;
  temper: Temper;
  pieces: readonly [thigh: T, shin: T, foot: T];
}
/** Where the hull is off the place it stands at, in that place's space (right, up, back), and how it is turned. */
export interface Off {
  at: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
}
/** The legs' moment. */
export interface Gear {
  /** How much of the time they have to unfold is gone, then of the time they have to fold: each 0 to 1. */
  out: number;
  fold: number;
  /** 0 they hang ready, 1 they push down after the ground as the hull rocks or leaves it. */
  bears: number;
  hull: Off;
}
/** Where a piece is in the ship's space: which one, its joint, its axes (right, up, back). */
export interface LegPlace {
  piece: 0 | 1 | 2;
  at: Vec3;
  axes: Axes;
}

const way = (p: readonly number[], q: readonly number[]) => Math.atan2(q[1] - p[1], q[0] - p[0]);
const far = (p: readonly number[], q: readonly number[]) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How far each joint of leg `i` is, `u` of the time gone: the one that leads, then the one that follows. */
const swung = (
  { from, long, lag, hitch }: Swing,
  i: number,
  u: number,
  over: readonly [number, number],
) => {
  const at = (late: number, later: number, by: number) => {
    const v = span(u, from[i] + late, from[i] + long[i] + later);
    return back(v + (hitch * Math.sin(2 * Math.PI * v)) / (2 * Math.PI), by);
  };
  return [at(0, 0, over[0]), at(lag[0], lag[1], over[1])] as const;
};
/** How far out leg `i`'s thigh and shin are: 0 tucked, 1 stood, a little over as they lock. */
export const outAt = ({ out, fold, over }: Temper, i: number, gear: Gear) => {
  if (gear.fold > 0) {
    const [shin, thigh] = swung(fold, i, gear.fold, [0, 0]);
    return [1 - thigh, 1 - shin] as const;
  }
  return swung(out, i, gear.out, over);
};

/** The thigh's and the shin's angles that put the ankle at (x, y), the knee outward; `shin` long. */
const bent = ({ hip, knee }: Joints, x: number, y: number, shin: number) => {
  const thigh = far(hip, knee);
  const d = Math.min(Math.hypot(x - hip[0], y - hip[1]), thigh + shin - 1e-4);
  const c = (thigh * thigh + d * d - shin * shin) / (2 * thigh * d);
  const a = way(hip, [x, y]) + Math.acos(Math.max(-1, Math.min(1, c)));
  const at = [hip[0] + thigh * Math.cos(a), hip[1] + thigh * Math.sin(a)];
  return [a, way(at, [x, y])] as const;
};

/** The twelve pieces of the legs at the moment `gear`, four times thigh, shin and foot; stood, without one. */
export const legPlaces = (j: Joints, temper: Temper, gear?: Gear): LegPlace[] => {
  const { hip, knee, ankle, z } = j;
  const [thighL, shinL] = [far(hip, knee), far(knee, ankle)];
  const [thigh0, shin0] = [way(hip, knee), way(knee, ankle)];
  const hull = gear?.hull;
  const [r, u, f] = basis(hull?.yaw ?? 0, hull?.pitch ?? 0, hull?.roll);
  const places: LegPlace[] = [];
  for (let i = 0; i < 4; i++) {
    const side = i < 2 ? 1 : -1;
    const end = i % 2 ? z : -z;
    let [a, b] = [thigh0, shin0];
    /** The shin's lean along the ship, and the foot's own axes in the ship's space. */
    let lean = 0;
    let foot: Axes = [
      [side, 0, 0],
      [0, 1, 0],
      [0, 0, side],
    ];
    if (gear && hull) {
      const [kt, ks] = outAt(temper, i, gear);
      const low = temper.hang[i] + GROUND.push * gear.bears;
      const [at, as] = bent(j, ankle[0], ankle[1] - low, shinL);
      [a, b] = [mix(TUCK.thigh, at, kt), mix(TUCK.shin, as, ks)];
      const x = side * (hip[0] + thighL * Math.cos(a) + shinL * Math.cos(b));
      const y = hip[1] + thighL * Math.sin(a) + shinL * Math.sin(b);
      // Where that is over the ground: near it the foot reaches for its own place, level, and on it stays there.
      const g = [0, 1, 2].map(k => hull.at[k] + r[k] * x + u[k] * y - f[k] * end);
      const near = 1 - ease((g[1] - ankle[1]) / GROUND.near);
      const flop = temper.trail * 4 * ks * (1 - ks);
      const [c, s] = [Math.cos(flop), Math.sin(flop)];
      foot = [
        [side * c, s, 0],
        [-side * s, c, 0],
        [0, 0, side],
      ];
      if (near > 0) {
        const d = [
          mix(g[0], side * ankle[0], near) - hull.at[0],
          Math.max(g[1], ankle[1]) - hull.at[1],
          mix(g[2], end, near) - hull.at[2],
        ];
        const on = (v: Vec3) => v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
        const [tx, ty, dz] = [side * on(r), on(u), -on(f) - end];
        const flat = Math.sqrt(shinL * shinL - dz * dz);
        const [a1, b1] = bent(j, tx, ty, flat);
        a = a1;
        // Its own angle before it leans by `dz`.
        const down = -Math.hypot(flat * Math.sin(b1), dz);
        b = Math.atan2(down, flat * Math.cos(b1));
        lean = Math.asin(dz / down);
        const [fr, fu, ff] = basis(near * hull.yaw, near * hull.pitch, near * hull.roll);
        // The ground's axes as the ship has them: its own turned back.
        const seen = (k: number): Vec3 => [fr[k], fu[k], -ff[k]];
        const [gx, gy, gz] = [seen(0), seen(1), seen(2)];
        const turned = (p: Vec3) =>
          [0, 1, 2].map(k => p[0] * gx[k] + p[1] * gy[k] + p[2] * gz[k]) as Vec3;
        foot = [turned(foot[0]), turned(foot[1]), turned(foot[2])];
      }
    }
    const kx = hip[0] + thighL * Math.cos(a);
    const ky = hip[1] + thighL * Math.sin(a);
    const [ct, st] = [Math.cos(a - thigh0), Math.sin(a - thigh0)];
    const [cs, ss] = [Math.cos(b - shin0), Math.sin(b - shin0)];
    const [cl, sl] = [Math.cos(lean), Math.sin(lean)];
    const fall = shinL * Math.sin(b);
    places.push(
      {
        piece: 0,
        at: [side * hip[0], hip[1], end],
        axes: [
          [side * ct, st, 0],
          [-side * st, ct, 0],
          [0, 0, side],
        ],
      },
      {
        piece: 1,
        at: [side * kx, ky, end],
        axes: [
          [side * cs, ss * cl, ss * sl],
          [-side * ss, cs * cl, cs * sl],
          [0, -side * sl, side * cl],
        ],
      },
      {
        piece: 2,
        at: [side * (kx + shinL * Math.cos(b)), ky + fall * cl, end + fall * sl],
        axes: foot,
      },
    );
  }
  return places;
};
