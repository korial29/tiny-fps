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
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { PAST, chain } from './chain';
import { SHAFT, sickle } from './model';
import {
  AHEAD,
  ARC,
  BEHIND,
  CLOSE,
  HIGH,
  LEAST_ROOM,
  OFF,
  OUT_FULL,
  PLAIN,
  RADIUS,
  ROUND,
  SEEN_LINKS,
  SIZE,
  STEP,
  STRIPS,
  TAPER,
  TILT,
  TIP,
  THROWN_OUT,
  WALLED,
  WHIRL_SAG,
} from './data';

export { THROWN_OUT } from './data';

/** Scratch vectors: these run for every piece of the arc, each frame. */
const [AT, WAS, HUB, WAY]: Vec3[] = [
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
  [0, 0, 0],
];

/** Where the blade of `p` would be `k` ticks into a sweep in the open, in `at`. One turn tilts up on his left, the next on his right, so that they cross before him. */
const open = (p: PlayerState, k: number, at: Vec3): Vec3 => {
  const turn = (k / REAP.turn) * TAU;
  const a = p.yaw + turn;
  const s = Math.sin(turn);
  const side = (((k / REAP.turn) % 2) + 2) % 2 < 1 ? 1 : -1;
  // Up one side and down the other, and over from one to the other behind him.
  const rise = Math.cos(turn) > 0 ? Math.abs(s) : Math.hypot(s, ROUND) / Math.hypot(1, ROUND);
  const high = HIGH + TILT * side * rise;
  at[0] = p.x - Math.sin(a) * RADIUS;
  at[1] = p.y + heightOf(p) * high;
  at[2] = p.z - Math.cos(a) * RADIUS;
  return at;
};

/** The middle of his turns. */
const hub = (p: PlayerState): Vec3 => {
  HUB[0] = p.x;
  HUB[1] = p.y + heightOf(p) * HIGH;
  HUB[2] = p.z;
  return HUB;
};

/** Looks at what is in the sickle's way in the ticks ahead of `r`'s: it is drawn in from a wall, and out again past it. */
const look = (r: Reel, p: PlayerState, world: World) => {
  const now = Math.floor(r.sweep * TICK_HZ);
  const { room } = r;
  const n = room.length;
  if (r.ahead > now + AHEAD || r.ahead < now - 1) {
    r.ahead = now - 1;
  }
  const o = hub(p);
  while (r.ahead < now + AHEAD) {
    const k = ++r.ahead;
    const to = open(p, k, AT);
    const far = Math.hypot(to[0] - o[0], to[1] - o[1], to[2] - o[2]);
    for (let i = 0; i < 3; i++) {
      WAY[i] = (to[i] - o[i]) / far;
    }
    const free = (ray(world, o, WAY, far + OFF) - OFF) / far;
    room[k % n] = Math.min(Math.max(free, LEAST_ROOM), 1, room[(k + n - 1) % n] + STEP);
    for (let i = 1; i < AHEAD; i++) {
      const [a, b] = [(k + n - i) % n, (k + n - i + 1) % n];
      room[a] = Math.min(room[a], room[b] + STEP);
    }
  }
};

/** Where the blade of `p` is `k` ticks into a sweep, between the walls. */
const orbit = (p: PlayerState, r: Reel, k: number): Vec3 => {
  const n = r.room.length;
  const i = Math.floor(k);
  const [a, b] = [r.room[(i + n) % n], r.room[(i + 1 + n) % n]];
  return mix(hub(p), open(p, k, AT), a + (b - a) * (k - i));
};

/**
 * Appends the sickle of `p` flying on its chain out of his right fist `hand`, seen from `eye`. Only
 * his `own` view has whole links: another's chain sweeps past too fast to tell them from stones.
 */
export const whirling = (
  out: Out,
  p: PlayerState,
  r: Reel,
  hand: Vec3,
  eye: Vec3,
  own = false,
  world?: World,
) => {
  if (r.reap < THROWN_OUT) {
    if (r.ahead >= 0) {
      r.room.fill(1);
      r.ahead = -1;
    }
    return;
  }
  if (world) {
    look(r, p, world);
  }
  const k = r.sweep * TICK_HZ;
  const tip = mix(hand, orbit(p, r, k), r.reap);
  const reach = sub(tip, hand);
  const away = unit(reach);
  // Close to the hand no longer than its chain: a wall near, or on its way back to the fist.
  const size = Math.min(Math.max(Math.hypot(...reach) / CLOSE, 1), SIZE);
  const at = add(tip, mix([0, 0, 0], away, -SHAFT.top * size * r.reap));
  // Its blade leads the way it flies.
  const way = unit(sub(open(p, k + 0.5, AT), open(p, k - 0.5, WAS)));
  const axes = aim(away, [way[0], way[1] + TIP, way[2]]);
  const near = Math.hypot(...sub(tip, eye)) < PLAIN;
  place(out, sickle(near ? 1 : 0), at, axes, [0, 0, 0], size);
  const ring = add(at, mix([0, 0, 0], away, -(SHAFT.butt + SHAFT.ring) * size));
  // Behind him it runs back past his eye.
  const ahead = -Math.sin(p.yaw) * away[0] - Math.cos(p.yaw) * away[2] > BEHIND;
  chain(out, hand, ring, WHIRL_SAG, eye, own ? (ahead ? undefined : PAST) : SEEN_LINKS);
};

/** Appends the arc its blade leaves: glowing, so after what casts a shadow. */
export const streak = (out: Out, p: PlayerState, r: Reel) => {
  if (r.reap < THROWN_OUT) {
    return;
  }
  const now = r.sweep * TICK_HZ;
  const step = (ARC.long * REAP.turn) / ARC.parts;
  const n = r.room.length;
  // Not from before the click: a sweep that follows another has its whole arc.
  const parts = r.reap > OUT_FULL ? ARC.parts : Math.min(ARC.parts, Math.floor(now / step));
  const edge = (i: number): [Vec3, number] => [
    orbit(p, r, now - i * step),
    // None where a wall keeps it in: the arc bends there.
    ARC.wide *
      Math.min(i / TAPER, 1 - i / ARC.parts) *
      r.reap *
      Math.max(0, WALLED[0] * r.room[Math.floor(now - i * step + n) % n] - WALLED[1]),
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
