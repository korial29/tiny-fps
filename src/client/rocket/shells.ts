// The launcher's rockets and grenades in flight: solid, lit, a grenade tumbling and then lying still. No DOM.
import { aim, place } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { ROCKET_LEN } from '../gun/rocket/constants';
import { rocket } from '../gun/rocket/rocket';
import { GRENADE, grenade } from '../gun/rocket/grenade';
import { CAN, GROWN, SCALE } from './constants';

/** A grenade's turn end over end (`tip`) and about its own axis (`roll`), and the way it last went, level. */
export interface Tumble {
  tip: number;
  roll: number;
  way: Vec3;
}

/** How fast (m/s) a grenade goes when it has done tumbling: under it, it comes to lie on its side. */
const LYING = 2.5;
/** Radians it tips a metre flown. */
const TIPS = 1.5;

/** Turns the grenade of `s` on by `dt` seconds at `speed` m/s along `d`. */
export const tumble = (s: Tumble, d: Vec3, speed: number, dt: number) => {
  const flat = Math.hypot(d[0], d[2]);
  if (flat > 0.05 && speed > 0.1) {
    s.way = [d[0] / flat, 0, d[2] / flat];
  }
  s.roll += (speed * flat * dt) / (GRENADE.r * CAN);
  if (speed > LYING) {
    s.tip += TIPS * speed * dt;
  } else {
    const flatAt = Math.round(s.tip / Math.PI) * Math.PI;
    s.tip += (flatAt - s.tip) * Math.min(1, 9 * dt);
  }
};

/** How far over what it touches the middle of a grenade tipped by `tip` is, `k` times its size: it never sinks in. */
export const lift = (tip: number, k: number) =>
  k * (GRENADE.r * Math.abs(Math.cos(tip)) + (GRENADE.long / 2) * Math.abs(Math.sin(tip)));

/** How large one `tail` metres out of its barrel is drawn. */
export const grown = (tail: number, most = SCALE) => 1 + (most - 1) * Math.min(1, tail / GROWN);

/** The tail of a rocket whose place is `p`. */
export const tailOf = (p: Vec3, d: Vec3, k: number): Vec3 =>
  p.map((v, i) => v - d[i] * ROCKET_LEN * 0.5 * k) as Vec3;

/** Appends a rocket with its middle at `p` going along the unit `d`, `k` times its size. */
export const drawRocket = (out: Out, p: Vec3, d: Vec3, k: number) => {
  const side: Vec3 = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [-d[2], 0, d[0]];
  place(out, rocket(2), p, aim(d, side), [0, 0, (ROCKET_LEN / 2) * k], k);
};

/** Appends a grenade touching `p` from above, turned as `s`. */
export const drawGrenade = (out: Out, p: Vec3, s: Tumble, k: number) => {
  const [x, , z] = s.way;
  const [c, n] = [Math.cos(s.tip), Math.sin(s.tip)];
  // Its long axis: level across its way when it lies, end over end as it tips.
  const f: Vec3 = [-z * c, n, x * c];
  const [r, u] = aim(f, [x, 0, z]);
  const [a, b] = [Math.cos(s.roll), Math.sin(s.roll)];
  const rr = r.map((v, i) => v * a + u[i] * b) as Vec3;
  const uu = u.map((v, i) => v * a - r[i] * b) as Vec3;
  place(out, grenade(2), [p[0], p[1] + lift(s.tip, k), p[2]], [rr, uu, f], [0, 0, 0], k);
};
