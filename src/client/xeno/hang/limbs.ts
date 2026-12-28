// The four limbs of the brood under a ceiling (hang.ts): each paw holds a point of the rock while the body goes on
// under it, lets go in its turn and reaches for the next, on the rock as it is there. Still, it feels for a better
// hold now and then. Before a drop the hind legs let go and swing; in the air the claws are thrown ahead. No DOM.
import { clamp, ease, rnd } from '../../gait/maths';
import { damp, sway } from '../../gait/spring';
import type { Vec3 } from '../../mesh';
import { inv } from '../../body/constants';
import { kit } from '../../classes/kit';
import { turn } from '../../rig';
import type { Quat } from '../../rig';
import {
  AT,
  DANGLE,
  DROP,
  DUTY,
  HOME,
  LIFT,
  RAGGED,
  RATE,
  ROOM,
  REGRIP,
  SHUFFLE,
  STANCE,
  STRAY,
  WARN,
  WEIGHT,
} from './data';
import type { Rock } from './hang';
import { along } from './vec';

export interface Paw {
  /** Whether it holds the rock, and where, or where it left it from. */
  on: boolean;
  at: Vec3;
  /** Where it is now, and how far off the rock in its reach, 0 to 1 at its top. */
  now: Vec3;
  k: number;
  /** Its reach: how far through (0 to 1), how long, its number, how high. */
  s: number;
  T: number;
  n: number;
  high: number;
  /** Its phase last frame. */
  u: number;
  /**
   * Let go of for good: how far (0 to 1), and its place off the hip or the shoulder in the hips' or the chest's own
   * frame (right, up the spine, off its back), springs; pose.ts finds where that is and gives the first.
   */
  free: number;
  off?: number[];
}

export interface Step {
  dt: number;
  t: number;
  S: Quat;
  O: Vec3;
  V: Vec3;
  speed: number;
  yaw: number;
  plane: number;
  /** How still it is, 0 to 1. */
  calm: number;
  rock?: Rock;
  /** Seconds into its warning, Infinity past it; and since it let go. */
  warned: number;
  fell: number;
  holds: boolean;
}

const paw = (): Paw => ({
  ...{ on: false, at: [0, 0, 0], now: [0, 0, 0], k: 0, s: 1, T: 0.3, n: 0, high: 0, u: 0 },
  ...{ free: 0, off: undefined },
});

export const createLimbs = () => {
  const paws = [0, 1, 2, 3].map(paw);
  let [id, ph, next, fresh] = [0, 0, 0, true];
  /** How much farther the right paw reaches than the left, how much more it is let go, the hind pair's then the fore's. */
  const reach: [number, number] = [0, 0];
  const lift: [number, number] = [0, 0];
  const grips: [number, number] = [0.5, 0.5];
  const out = { paws, reach, lift, grips, free: 0, surge: 0, side: 0, start, update };

  function start(who: number, from?: Vec3[]) {
    [id, ph, next, fresh] = [who, rnd(who, 1), 0, !from];
    paws.forEach((w, i) => {
      Object.assign(w, paw(), { n: 10 * i, on: false });
      if (from) {
        // Over onto the ceiling one after the other, the fore paws first.
        [w.at, w.now, w.s, w.T, w.high] = [from[i], from[i], 0, [0.4, 0.5, 0.2, 0.3][i], 0.1];
      }
    });
  }

  /** Lets go of the rock, for `T` seconds. */
  const loose = (w: Paw, T: number, high: number) => {
    [w.on, w.s, w.T, w.at] = [false, 0, T, w.now];
    w.n++;
    w.high = high * (1 + LIFT.uneven * (2 * rnd(id, w.n) - 1));
  };

  function update(e: Step) {
    const { dt, t, O, V, speed, plane, calm } = e;
    const [F, R]: Vec3[] = [
      [-Math.sin(e.yaw), 0, -Math.cos(e.yaw)],
      [-Math.cos(e.yaw), 0, Math.sin(e.yaw)],
    ];
    const moves = speed > RATE.from;
    const duty = DUTY.slow + (DUTY.fast - DUTY.slow) * clamp(speed / DUTY.at);
    const long = STANCE.shortest + (STANCE.long - STANCE.shortest) * ease(speed / STANCE.at);
    const rate = Math.max(RATE.least, (speed * duty) / long);
    const half = Math.min((speed * duty) / rate, long) / 2;
    // Its pace comes and goes.
    ph += moves && e.holds ? rate * dt * (1 + WEIGHT.pace * kit.poses.wander(t, id + 7, 0.9)) : 0;
    const way: Vec3 = speed > 0.01 ? [V[0] / speed, 0, V[2] / speed] : F;
    /** Its mark in the frame of the body: ahead, out. */
    const mark = (i: number) => {
      const [f, r] = i > 1 ? HOME.fore : HOME.hind;
      return [f + (i > 1 ? HOME.ahead : -HOME.waits) * calm, i % 2 ? r : -r];
    };
    const rel = (at: Vec3) => {
      const d = [at[0] - O[0], at[2] - O[2]];
      return [d[0] * F[0] + d[1] * F[2], d[0] * R[0] + d[1] * R[2]];
    };
    const busy = paws.filter(w => !w.on && w.s < 1).length;
    if (e.holds && calm > 0.8 && !(e.warned >= 0)) {
      next = next || t + 0.4 + REGRIP.every[0] * rnd(id, Math.floor(t));
    } else {
      next = 0;
    }
    paws.forEach((w, i) => {
      const [hind, s] = [i < 2, i % 2 ? 1 : -1];
      // One hand lets go of the rock after the other.
      const holds = e.holds || (!hind && !w.free && w.on && e.fell < DROP.last * (i - 2));
      if (!holds || e.warned >= (hind ? WARN.legs[turnOf(i)] : Infinity)) {
        return swing(w, i, e);
      }
      if (!e.holds) {
        return;
      }
      const [f0, r0] = mark(i);
      const slip = RAGGED.beat * kit.poses.wander(ph, id + 31 * i, 0.7);
      const u = (((ph - AT[i] - slip) % 1) + 1) % 1;
      const wrapped = u < w.u - 0.5;
      w.u = u;
      if (w.on) {
        const [f, r] = rel(w.at);
        const off = Math.hypot(f - f0, r - r0);
        const [f1, f2, r1, r2] = hind ? ROOM.hind : ROOM.fore;
        if (f < f1 || f > f2 || r * s < r1 || r * s > r2) {
          // Too near its root or too far off for the limb: it must let go.
          loose(w, SHUFFLE.takes * 0.6, 0.7 * LIFT.most);
        } else if (moves) {
          if (wrapped || off > half + STRAY) {
            loose(w, ((1 - duty) / rate) * (0.94 + 0.12 * rnd(id, w.n + 71)), LIFT.most);
          }
        } else if (off > SHUFFLE.off && busy < (off > 0.4 ? 2 : 1)) {
          loose(w, SHUFFLE.takes * (0.85 + 0.3 * rnd(id, w.n + 71)), 0.6 * LIFT.most);
        } else if (
          next &&
          t > next &&
          !busy &&
          Math.floor(4 * rnd(id, Math.floor(7 * next))) === i
        ) {
          loose(w, REGRIP.takes * (0.8 + 0.5 * rnd(id, w.n + 71)), REGRIP.lift);
          next = t + REGRIP.every[0] + REGRIP.every[1] * rnd(id, w.n + 5);
        } else if (next && t > next + 0.05) {
          next += 0.05;
        }
      }
      if (!w.on) {
        w.s = fresh ? 1 : Math.min(1, w.s + dt / w.T);
        const [a, b] = [2 * rnd(id, w.n + 13) - 1, 2 * rnd(id, w.n + 29) - 1];
        const wide = moves ? [RAGGED.ahead, RAGGED.side] : [REGRIP.off, 0.6 * REGRIP.off];
        const ahead = (1 - w.s) * w.T;
        // No two strides as long.
        const step = half * (1 - RAGGED.short * rnd(id, w.n + 53));
        // Its next hold, within the limb's own room beside the body as it will be then.
        const [f1, f2, r1, r2] = hind ? ROOM.hind : ROOM.fore;
        const f = clamp(f0 + a * wide[0] + step * (way[0] * F[0] + way[2] * F[2]), f1, f2 - 0.03);
        const r =
          s * clamp(s * (r0 + b * wide[1] + step * (way[0] * R[0] + way[2] * R[2])), r1, r2);
        const to: Vec3 = [
          O[0] + F[0] * f + R[0] * r + V[0] * ahead,
          0,
          O[2] + F[2] * f + R[2] * r + V[2] * ahead,
        ];
        to[1] = clamp(e.rock?.(to[0], to[2]) ?? plane, plane - 0.4, plane + 0.45);
        // A hand off quickly, slower as it feels for the rock; a knee folds before its thigh comes.
        const g = hind ? w.s ** 1.4 : 1 - (1 - w.s) ** 1.25;
        const E = g * g * g * (g * (6 * g - 15) + 10);
        w.k = Math.sin(Math.PI * w.s ** 0.6);
        w.now = along(w.at, along(to, w.at, -1), E);
        w.now = along(w.now, R, s * LIFT.round[i % 2] * w.k ** 2 * (moves ? 1 : 0.4));
        w.now[1] -= w.high * w.k;
        const kept = room(e, w.now, hind, s);
        if (w.s >= 1 && Math.hypot(...along(kept, w.now, -1)) > 0.04) {
          // The body is not round yet: it hangs on to its place beside it.
          [w.now, w.k] = [kept, 0.3];
          return;
        }
        w.now = kept;
        if (w.s >= 1) {
          [w.on, w.at, w.now, w.k] = [true, to, to, 0];
        }
      } else {
        w.now = w.at;
      }
      [w.free, w.off] = [0, undefined];
      if (!hind) {
        // Closed on the rock, open as it reaches, working a little on its hold.
        const g = e.warned >= 0 ? 0.72 : 0.5 + 0.12 * kit.poses.wander(t, id + 47 * s, 0.8);
        grips[i - 2] += (g * (1 - 0.8 * w.k) - grips[i - 2]) * (1 - Math.exp(-18 * dt));
      }
    });
    fresh = false;
    const at = paws.map(w => rel(w.now)[0]);
    const share = (v: number) => clamp(v / STANCE.long, -1.1, 1.1);
    [reach[0], reach[1]] = [share(at[1] - at[0]), share(at[3] - at[2])];
    const k = paws.map(w => (w.free > 0 ? 0 : w.k));
    [lift[0], lift[1]] = [k[1] - k[0], k[3] - k[2]];
    out.free = k[0] + k[1] + k[2] + k[3];
    out.side = k[1] + k[3] - k[0] - k[2];
    out.surge = k[0] + k[1] - k[2] - k[3];
  }

  /** `at` brought into the reach a limb has beside the body as it is turned. */
  const room = ({ S, O }: Step, at: Vec3, hind: boolean, s: number): Vec3 => {
    const v = turn(inv(S), along(at, O, -1));
    const [f1, f2, r1, r2] = hind ? ROOM.hind : ROOM.fore;
    const over = ROOM.over;
    return along(
      O,
      turn(S, [
        s * clamp(s * v[0], r1 - over, r2 + over),
        clamp(v[1], -ROOM.up, ROOM.down),
        -clamp(-v[2], f1 - over, f2 + over),
      ]),
      1,
    );
  };

  /** Which hind leg lets go first. */
  const turnOf = (i: number) => (rnd(id, 9) < 0.5 ? i : 1 - i);

  /** Let go of the rock: a leg swinging from the hip, an arm cocked then thrown, each in its girdle's own frame. */
  const swing = (w: Paw, i: number, { dt, holds, fell }: Step) => {
    const [hind, s] = [i < 2, i % 2 ? 1 : -1];
    w.on = false;
    w.k += (0 - w.k) * (1 - Math.exp(-12 * dt));
    w.free = Math.min(1, w.free + dt / (hind ? WARN.drops : i > 2 ? 0.24 : 0.14));
    if (!w.off) {
      return;
    }
    const off = w.off;
    if (hind) {
      // Never the two alike.
      const k = i ? 1 : 0.9;
      const [o, d, u] = holds ? DANGLE.at : DANGLE.lands;
      [s * o * (2 - k), d * k, u / k].forEach((v, j) =>
        sway(off, 2 * j, v, DANGLE.rate, dt, holds ? DANGLE.damping : 0.8),
      );
    } else {
      const [o, d, u] = fell > DROP.cock + (i > 2 ? DROP.last : 0) ? DROP.claws : DROP.cocked;
      // The one claw a beat after the other, lower and wider.
      const lag = i > 2 ? 1 : 0.55;
      [s * (o + 0.3 * (1 - lag)), d * lag, u / lag].forEach((v, j) =>
        damp(off, 2 * j, v, (1.6 / DROP.throws) * lag, dt),
      );
      grips[i - 2] += (0.3 - grips[i - 2]) * (1 - Math.exp(-20 * dt));
    }
  };

  return out;
};
