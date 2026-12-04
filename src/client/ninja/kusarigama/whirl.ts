// The kusarigama's reaping as drawn (the user, 2026-12-03): the sickle flies round the ninja, two turns
// a sweep, each on its own diagonal, and is before him as the sweep strikes (REAP). In the world, not in the own
// view's hands: walls and bodies hide it.
import { TICK_HZ } from '../../../shared/constants/core';
import { REAP } from '../../../shared/ninja/constants';
import { TAU, heightOf } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { add, aim, mix, place, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import type { Reel } from './beat';
import { chain } from './chain';
import { SHAFT, sickle } from './model';

/** The turns' radius (m to the blade), and as shares of the ninja's height: theirs, and how far they tilt up one side and down the other. */
const [RADIUS, HIGH, TILT] = [REAP.reach, 0.68, 0.58];
/** The sickle's size in flight, as the other blades thrown: it reads from afar. */
const SIZE = 1.9;
/** The arc it leaves: turns long, its pieces, its height (m), and the light of its two strips: bright against a dark wall, dark against a pale roof. */
const ARC = { long: 0.36, parts: 14, wide: 0.2 };
const STRIPS = [
  [0.72, 0.77, 0.84],
  [0.16, 0.18, 0.22],
];
/** How far the blade's flat is tipped up, so that it is seen from his eye and not edge on. */
const TIP = 0.9;
/** Under this much of the way out it is in the hand (draw.ts). */
export const THROWN_OUT = 0.06;
/** Past these metres from the eye the plain sickle. */
const PLAIN = 14;

/**
 * Where the blade of `p` is `k` ticks into a sweep. One turn tilts up on his left, the next on his
 * right, so that they cross before him; they change behind his back, where both are level.
 */
const orbit = (p: PlayerState, k: number): Vec3 => {
  const turn = (k / REAP.turn) * TAU;
  const a = p.yaw + turn;
  const side = Math.floor(k / REAP.turn + 0.5) & 1 ? -1 : 1;
  const high = HIGH + TILT * side * Math.sin(turn);
  return [p.x - Math.sin(a) * RADIUS, p.y + heightOf(p) * high, p.z - Math.cos(a) * RADIUS];
};

/**
 * Appends the sickle of `p` flying on its chain out of his right fist `hand`, seen from `eye`. Only
 * his `own` view has whole links: another's chain sweeps past too fast to tell them from stones.
 */
export const whirling = (out: Out, p: PlayerState, r: Reel, hand: Vec3, eye: Vec3, own = false) => {
  if (r.reap < THROWN_OUT) {
    return;
  }
  const k = r.sweep * TICK_HZ;
  const tip = mix(hand, orbit(p, k), r.reap);
  const away = unit(sub(tip, hand));
  const at = add(tip, mix([0, 0, 0], away, -SHAFT.top * SIZE));
  // Its blade leads the way it flies.
  const way = unit(sub(orbit(p, k + 0.5), orbit(p, k - 0.5)));
  const axes = aim(away, [way[0], way[1] + TIP, way[2]]);
  const near = Math.hypot(...sub(tip, eye)) < PLAIN;
  place(out, sickle(near ? 1 : 0), at, axes, [0, 0, 0], SIZE);
  const ring = add(at, mix([0, 0, 0], away, -(SHAFT.butt + SHAFT.ring) * SIZE));
  chain(out, hand, ring, 0.03, eye, own ? undefined : 0);
};

/** Appends the arc its blade leaves: glowing, so after what casts a shadow. */
export const streak = (out: Out, p: PlayerState, r: Reel) => {
  if (r.reap < THROWN_OUT) {
    return;
  }
  const now = r.sweep * TICK_HZ;
  const step = (ARC.long * REAP.turn) / ARC.parts;
  // Not from before the click: a sweep that follows another has its whole arc.
  const parts = r.reap > 0.99 ? ARC.parts : Math.min(ARC.parts, Math.floor(now / step));
  const edge = (i: number): [Vec3, number] => [
    orbit(p, now - i * step),
    ARC.wide * Math.min(i / 3, 1 - i / ARC.parts) * r.reap,
  ];
  let [a, w] = edge(0);
  for (let i = 1; i <= parts; i++) {
    const [b, x] = edge(i);
    STRIPS.forEach((rgb, n) => {
      // The bright strip over the dark one.
      const at = (q: Vec3, h: number): Vec3 => [q[0], q[1] + (h * (1 - n)) / 2, q[2]];
      const under = (q: Vec3, h: number): Vec3 => [q[0], q[1] - (h * n) / 2, q[2]];
      const [c, d, e, f] = [at(a, w), at(b, x), under(b, x), under(a, w)];
      for (const v of [c, d, e, c, e, f]) {
        out.push(...v, 0, 1, 0, rgb[0], rgb[1], -2, rgb[2]);
      }
    });
    [a, w] = [b, x];
  }
};
