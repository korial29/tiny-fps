// The dreadlocks of the Hunter's bare head as they hang in the conquest's character picture
// (data/hair.ts; the user, 2026-12-23): each bends from where it leaves the scalp, its upper half then
// its end swinging behind the head on a heavy rope's spring, its end kept back by the shoulders it
// lies on. With the head upright and square on the chest each is as it was sculpted. Their swing is
// the runner's (Runner.hair), solved exactly over each frame, so the pace of the frames does not
// change it.
import { STRIDE, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { kit } from '../classes/kit';
import { inv } from '../body/constants';
import { arc } from '../gait/maths';
import { drift } from '../ready/life';
import { JOINT as J, axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { ease, span } from '../shape/ease';
import { sinHash } from '../shape/sinhash';
import { room } from '../verts';
import type { Out } from '../verts';
import { CANNON_HINGE, CANNON_POST, HEAD_RISE } from './constants';
import { BREAST, GIVE, HANG, RODS } from './data/hair';
import { SEAT } from './data/face';
import { HUNTER_REST } from './rest';

/** A lock as it is bent: its points from the scalp to its tip in the head's frame, at rest. */
interface Hung {
  /** Its vertices among the hair's, from and past. */
  from: number;
  to: number;
  nodes: Vec3[];
  /** How far each node follows the upper half's swing, and the end's over it. */
  mid: number[];
  tip: number[];
  /** How near each node may come to the skull, the neck and the cannon's post (sculpted nearer: as it is), and how far behind the breast's face, if it falls on it. */
  room: [skull: number, neck: number, post: number, breast: number][];
  /** The seconds its end clings to the shoulders. */
  cling: number;
  /** Its own pace against the others'. */
  pace: number;
}

/** The hair of a level of detail: its vertices in the head's frame, and where along its lock each is (a node, and on to the next). */
export interface Hair {
  vertices: number[];
  along: Float32Array;
  locks: Hung[];
}

/**
 * The runner's locks: for each, the tilt (x, z) and the turn (y) of its upper half and of its end in the world, and
 * their speeds, then the turn of the head from the chest its end has yielded to. */
export interface Swing {
  t: number;
  v: Float64Array;
}

/** The numbers a lock keeps in Swing.v. */
const FLOATS = 13;

/** The skull as the locks meet it: an upright oval in the head's frame from the jaw up, its half width, front and back. */
const OVAL = {
  from: SEAT.at + SEAT.lift + HEAD_RISE - HUNTER_REST[J.HEAD][1],
  wide: 0.122 * SEAT.size[0],
  front: 0.15 * SEAT.size[2],
  back: 0.19 * SEAT.size[2],
};
/** How far out of the skull's oval `p` is: 1 on it, Infinity under the jaw. */
const ovalOf = ([x, y, z]: Vec3) =>
  y < OVAL.from
    ? Infinity
    : Math.sqrt((x / OVAL.wide) ** 2 + (z / (z < 0 ? OVAL.front : OVAL.back)) ** 2);

/** From the nearest point of the rod `a` to `b` to `p`, and how far that is. */
const offRod = (p: Vec3, a: Vec3, b: Vec3): [Vec3, number] => {
  const [d, e] = [sub(b, a), sub(p, a)];
  const t = Math.min(
    1,
    Math.max(0, (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)),
  );
  const o: Vec3 = [e[0] - t * d[0], e[1] - t * d[1], e[2] - t * d[2]];
  return [o, Math.sqrt(o[0] ** 2 + o[1] ** 2 + o[2] ** 2)];
};

const [HEAD, CHEST] = [HUNTER_REST[J.HEAD], HUNTER_REST[J.CHEST]];
const NECK_TOP = sub([0, RODS.neck.top, 0], HEAD);
/** The rods' ends that the chest carries, and its joint, in its frame. */
const ON_CHEST = ([[0, RODS.neck.foot, 0], CANNON_POST, CANNON_HINGE, CHEST] as Vec3[]).map(p =>
  sub(p, CHEST),
);
/** The same in the head's frame, on the runner's joints `pos`, `rot`. */
const rodsOf = (pos: Vec3[], rot: Quat[]): Vec3[] =>
  ON_CHEST.map(p => {
    const q = turn(rot[J.CHEST], p);
    return turn(inv(rot[J.HEAD]), q.map((v, k) => v + pos[J.CHEST][k] - pos[J.HEAD][k]) as Vec3);
  });
/** How far ahead the breast is `x` from the middle at the height `y` (-z). */
const breastAt = (x: number, y: number) => {
  const [low, high] = BREAST.ahead;
  return (
    low +
    (high - low) * span(y, BREAST.low, BREAST.high) +
    BREAST.round * Math.max(0, Math.abs(x) - BREAST.flat) ** 2
  );
};
const UPRIGHT: Quat[] = HUNTER_REST.map(() => [0, 0, 0, 1]);

const hairs: Partial<Record<number, Hair>> = {};
/** The hair at `lod`, built once, of `parts`, the bare head's (hunterRig()). */
export const hairOf = (lod: 0 | 1 | 2, parts: Record<string, number[]>): Hair => {
  const at = +!!lod;
  if (hairs[at]) {
    return hairs[at]!;
  }
  const vertices: number[] = [];
  const along: number[] = [];
  const last = HANG.nodes - 1;
  const [foot, post, hinge] = rodsOf(HUNTER_REST, UPRIGHT);
  const locks = kit.hunter.bareLife(lod).strands.map((k, n): Hung => {
    const from = along.length;
    const points = Array.from({ length: 65 }, (_, i) => sub(k.at(i / 64), HEAD));
    const v = parts[k.part];
    for (let i = k.from; i < k.to; i += STRIDE) {
      const p = sub([v[i], v[i + 1], v[i + 2]], HEAD);
      vertices.push(...p, ...v.slice(i + 3, i + STRIDE));
      let [near, best] = [0, Infinity];
      points.forEach((q, j) => {
        const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
        [near, best] = d < best ? [j, d] : [near, best];
      });
      along.push(last * span(near / 64, k.free, 1));
    }
    const nodes = Array.from({ length: HANG.nodes }, (_, i) =>
      sub(k.at(k.free + ((1 - k.free) * i) / last), HEAD),
    );
    const vary = (i: number) => 1 + HANG.vary * (2 * sinHash(n * 5.3 + i) - 1);
    return {
      ...{ from, to: along.length, nodes },
      mid: nodes.map((_, i) => ease(span(i / last, GIVE.mid[0], GIVE.mid[1]))),
      tip: nodes.map((_, i) => ease(span(i / last, GIVE.tip[0], GIVE.tip[1]))),
      room: nodes.map(p => [
        Math.min(1, ovalOf(p)),
        Math.min(RODS.neck.radius, offRod(p, foot, NECK_TOP)[1]),
        Math.min(RODS.post.radius, offRod(p, post, hinge)[1]),
        k.chest && p[2] < -0.1
          ? Math.max(0, HEAD[2] + p[2] - breastAt(p[0], HEAD[1] + p[1]))
          : Infinity,
      ]),
      cling: (k.chest ? HANG.cling.chest : HANG.cling.nape) * vary(2),
      pace: vary(3),
    };
  });
  return (hairs[at] = { vertices, along: Float32Array.from(along), locks });
};

/** The heading of `q`, and its tilt on it about the right and the rear axes. */
const headingOf = (q: Quat): [number, number, number] => {
  const [x, , z] = turn(q, [0, 0, -1]);
  const yaw = Math.atan2(-x, -z);
  const t = mul(axis([0, 1, 0], -yaw), q);
  return [2 * t[0] * Math.sign(t[3]), yaw, 2 * t[2] * Math.sign(t[3])];
};

/** Moves the place `v[i]` and its speed `v[i + 1]` on by `dt` toward `to`: a damped spring, solved. */
const sprung = (v: Float64Array, i: number, to: number, hz: number, damp: number, dt: number) => {
  const w = 2 * Math.PI * hz;
  const own = w * Math.sqrt(1 - damp * damp);
  const [x, s] = [v[i] - to, v[i + 1]];
  const b = (s + damp * w * x) / own;
  const [e, c, n] = [Math.exp(-damp * w * dt), Math.cos(own * dt), Math.sin(own * dt)];
  v[i] = to + e * (x * c + b * n);
  v[i + 1] = e * (s * c - ((damp * w * s + w * w * x) / own) * n);
};

const held = (x: number) => Math.min(HANG.most, Math.max(-HANG.most, x));

/** The hair's places for one lock: a turn and a place a node, reused. */
const TURNS: Quat[] = [];
const PLACES: Vec3[] = [];
const PUSHED: Vec3[] = [];
/** How much a node gives with one so many nodes off that is pushed. */
const SPREAD = Array.from({ length: HANG.nodes }, (_, i) => Math.exp(-((i / HANG.spread) ** 2)));

/** The locks' swing at `t`, on from `was`: at rest under the head when there is none. */
export const swung = (
  hair: Hair,
  rot: Quat[],
  was: Swing | undefined,
  t: number,
  seed: number,
): Swing => {
  const me = was ?? { t, v: new Float64Array(FLOATS * hair.locks.length) };
  const dt = was ? t - was.t : 0;
  const [hx, hy, hz] = headingOf(rot[J.HEAD]);
  const turned = arc(headingOf(rot[J.CHEST])[1], hy);
  const { v } = me;
  hair.locks.forEach((lock, n) => {
    const o = FLOATS * n;
    // Its end stays with the chest it lies on as the head turns, then slides after it.
    const yielded = was ? turned + (v[o + 12] - turned) * Math.exp(-dt / lock.cling) : turned;
    v[o + 12] = yielded;
    const away = yielded - turned - HANG.keep * turned;
    const air = (k: number) => HANG.air[0] * drift(t, seed + 11 * n + k, HANG.air[1] * lock.pace);
    for (const half of [0, 1]) {
      const to = [
        HANG.stiff * hx + air(half * 3) * (1 + half),
        hy + away * (half ? 1 : HANG.half),
        HANG.stiff * hz + air(half * 3 + 1) * (1 + half),
      ];
      for (const k of [0, 1, 2]) {
        const i = o + 6 * half + 2 * k;
        // The end hangs from the upper half: it goes where that swings, past where it is to rest.
        let goal = to[k];
        if (half) {
          goal +=
            0.6 * (v[o + 2 * k] - (k === 1 ? hy + away * HANG.half : HANG.stiff * (k ? hz : hx)));
        }
        if (k === 1) {
          // The short way round.
          goal = v[i] + arc(v[i], goal);
        }
        if (!was) {
          v[i] = goal;
        } else if (dt > 0) {
          sprung(v, i, goal, HANG.hz[half] * lock.pace, HANG.damp[half], dt);
        }
      }
    }
  });
  me.t = t;
  return me;
};

/**
 * The lock `n` as it hangs on the joints `rot`: into TURNS and PLACES, its nodes' turns and places in
 * the head's frame, kept out of the skull, the neck, the post (`rods`, rodsOf()) and
 * the breast (`chest`, the turn into the chest's frame).
 */
const hang = (
  lock: Hung,
  n: number,
  swing: Swing,
  head: number[],
  rods: Vec3[],
  chest: Quat,
): void => {
  const v = swing.v;
  const o = FLOATS * n;
  /** How far the half `h` is from the head on the axis `k`. */
  const off = (h: number, k: number) =>
    held(k === 1 ? arc(head[1], v[o + 6 * h + 2]) : v[o + 6 * h + 2 * k] - head[k]);
  const [mx, my, mz, tx, ty, tz] = [
    off(0, 0),
    off(0, 1),
    off(0, 2),
    off(1, 0),
    off(1, 1),
    off(1, 2),
  ];
  const ahead = turn(inv(chest), [0, 0, -1]);
  let p = lock.nodes[0];
  for (let i = 0; i < lock.nodes.length; i++) {
    const [a, b] = [lock.mid[i] * (1 - lock.tip[i]), lock.tip[i]];
    const lean = mul(axis([1, 0, 0], a * mx + b * tx), axis([0, 0, 1], a * mz + b * tz));
    if (i) {
      const d = turn(lean, sub(lock.nodes[i], lock.nodes[i - 1]));
      p = [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
    }
    const round = axis([0, 1, 0], a * my + b * ty);
    TURNS[i] = mul(round, lean);
    const at = turn(round, p);
    const push: Vec3 = [0, 0, 0];
    const [skull, neck, post, breast] = lock.room[i];
    const out = ovalOf(at);
    if (out < skull) {
      push[0] += at[0] * (skull / out - 1);
      push[2] += at[2] * (skull / out - 1);
    }
    for (const [from, to, least] of [
      [rods[0], NECK_TOP, neck],
      [rods[1], rods[2], post],
    ] as [Vec3, Vec3, number][]) {
      const [way, far] = offRod(at, from, to);
      if (far < least && far > 1e-6) {
        way.forEach((x, k) => (push[k] += x * (least / far - 1)));
      }
    }
    if (breast < Infinity) {
      // In the chest's frame, out ahead of it.
      const c = turn(chest, sub(at, rods[3]));
      const deep = c[2] + CHEST[2] - breastAt(c[0], c[1] + CHEST[1]) - breast;
      ahead.forEach((x, k) => (push[k] += x * Math.max(0, deep)));
    }
    const long = Math.sqrt(push[0] ** 2 + push[1] ** 2 + push[2] ** 2);
    const some = long > HANG.give ? HANG.give / long : 1;
    PUSHED[i] = [push[0] * some, push[1] * some, push[2] * some];
    PLACES[i] = at;
  }
  // The rope gives as a whole where it meets something, less and less away from there: no corner.
  const last = lock.nodes.length - 1;
  for (let i = 1; i <= last; i++) {
    const sum: Vec3 = [0, 0, 0];
    let all = 0;
    for (let j = 1; j <= last; j++) {
      const d = PUSHED[j];
      // The hardest pressed counts the most.
      const w = SPREAD[Math.abs(i - j)] * (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
      all += w;
      d.forEach((x, k) => (sum[k] += w * x));
    }
    if (all > 1e-12) {
      sum.forEach((x, k) => (PLACES[i][k] += (lock.mid[i] * x) / (all + 1e-6)));
    }
  }
};

/** Each lock's nodes in the head's frame, as they hang: what the tests and the reports measure. */
export const hungNodes = (hair: Hair, pos: Vec3[], rot: Quat[], swing: Swing): Vec3[][] => {
  const [head, rods] = [headingOf(rot[J.HEAD]), rodsOf(pos, rot)];
  const chest = mul(inv(rot[J.CHEST]), rot[J.HEAD]);
  return hair.locks.map((lock, n) => {
    hang(lock, n, swing, head, rods, chest);
    return PLACES.slice(0, lock.nodes.length).map(p => [...p] as Vec3);
  });
};

/** Draws the hair on the Hunter's joints `pos` (hunterPose()) and `rot`. */
export const drawHair = (out: Out, hair: Hair, pos: Vec3[], rot: Quat[], swing: Swing): void => {
  const [head, rods] = [headingOf(rot[J.HEAD]), rodsOf(pos, rot)];
  const chest = mul(inv(rot[J.CHEST]), rot[J.HEAD]);
  const { vertices: v, along } = hair;
  const [hq, hp] = [rot[J.HEAD], pos[J.HEAD]];
  const start = out.length;
  const dst = room(out, v.length);
  /** Each node's turn in the world as three columns, and its place less its own turned rest place. */
  const m = new Float64Array(12 * HANG.nodes);
  hair.locks.forEach((lock, n) => {
    hang(lock, n, swing, head, rods, chest);
    for (let i = 0; i < HANG.nodes; i++) {
      const q = mul(hq, TURNS[i]);
      const [a, b, c] = [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, 1])];
      const [at, r] = [turn(hq, PLACES[i]), lock.nodes[i]];
      for (let k = 0; k < 3; k++) {
        const e = 12 * i + 4 * k;
        [m[e], m[e + 1], m[e + 2]] = [a[k], b[k], c[k]];
        m[e + 3] = hp[k] + at[k] - a[k] * r[0] - b[k] * r[1] - c[k] * r[2];
      }
    }
    for (let j = lock.from; j < lock.to; j++) {
      const i = Math.min(HANG.nodes - 2, Math.floor(along[j]));
      const f = along[j] - i;
      const [o, w] = [j * STRIDE, start + j * STRIDE];
      const e = 12 * i;
      let l = 0;
      for (let k = 0; k < 12; k += 4) {
        const a = m[e + k] + (m[e + k + 12] - m[e + k]) * f,
          b = m[e + k + 1] + (m[e + k + 13] - m[e + k + 1]) * f,
          c = m[e + k + 2] + (m[e + k + 14] - m[e + k + 2]) * f,
          d = m[e + k + 3] + (m[e + k + 15] - m[e + k + 3]) * f;
        dst[w + k / 4] = a * v[o] + b * v[o + 1] + c * v[o + 2] + d;
        const x = a * v[o + 3] + b * v[o + 4] + c * v[o + 5];
        dst[w + 3 + k / 4] = x;
        l += x * x;
      }
      l = 1 / (Math.sqrt(l) || 1);
      dst[w + 3] *= l;
      dst[w + 4] *= l;
      dst[w + 5] *= l;
      dst[w + 6] = v[o + 6];
      dst[w + 7] = v[o + 7];
      dst[w + 8] = v[o + 8];
      dst[w + 9] = v[o + 9];
    }
  });
  out.length = start + v.length;
};
