// The dreadlocks of the Hunter as they hang: his bare head's in the conquest's character picture
// (data/hair.ts; the user, 2026-12-23), and since 2026-12-24 his helmet's, which also lie on his
// shoulders, chest and back (drape.ts) and trail as he runs. Each bends from where it leaves the scalp, its upper half then
// its end swinging behind the head on a heavy rope's spring, its end kept back by the shoulders it
// lies on. With the head upright and square on the chest each is as it was sculpted. Their swing is
// the runner's (Runner.hair), solved exactly over each frame, so the pace of the frames does not
// change it.
import { STRIDE, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { kit } from '../classes/kit';
import { clamp } from '../../shared/maths/clamp';
import { inv } from '../body/constants';
import { arc } from '../gait/maths';
import { drift } from '../ready/life';
import { JOINT as J, axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { ease, span } from '../shape/ease';
import type { Slices } from '../shape/slices';
import { sinHash } from '../shape/sinhash';
import { room } from '../verts';
import type { Out } from '../verts';
import { CANNON_HINGE, CANNON_POST, HEAD_AHEAD, HEAD_RISE } from './constants';
import { BREAST, DRAPE, GIVE, HANG, HELMED, RODS } from './data/hair';
import { SEAT } from './data/face';
import { clearOf, drape, shouldersOf, trunkOf } from './drape';
import type { Shoulders, Trunk } from './drape';
import { helmetStrands } from './model/head';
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
  /** How near each may come to the trunk's outside, under the helmet. */
  lie: number[];
  /** Out of the head from its root, level, of length 1: where a fall lifts it. */
  way: [x: number, z: number];
  /** The seconds its end clings to the shoulders. */
  cling: number;
  /** Its own pace against the others'. */
  pace: number;
}

/** The hair of a level of detail: its vertices in the head's frame, and where along its lock each is (a node, and on to the next). */
export interface Hair {
  vertices: number[];
  along: Float32Array;
  /** The first of the vertices each is the same as (the corners triangles share), itself mostly: bent once, then copied. */
  first: Uint32Array;
  locks: Hung[];
  /** The skull or the helmet they keep out of. */
  skull: Oval;
  /** What the helmet's lie on; the bare head's are kept off the breast alone. */
  trunk?: Trunk;
}

/**
 * The runner's locks: for each, the tilt (x, z) and the turn (y) of its upper half and of its end in the world, and
 * their speeds, then the turn of the head from the chest its end has yielded to. */
export interface Swing {
  t: number;
  v: Float64Array;
  /** Under the helmet, how far each length's way lay from the way it would hang, in the chest's frame (drape.ts), and the seconds each has yet to live through, Infinity at first. */
  aside?: Float64Array;
  due?: Float64Array;
}

/** The numbers a lock keeps in Swing.v. */
const FLOATS = 13;

type Oval = { from: number; at: number; wide: number; front: number; back: number };
/** The skull as the locks meet it: an upright oval in the head's frame from the jaw up, how far back its middle is, its half width, front and back. */
const OVAL: Oval = {
  from: SEAT.at + SEAT.lift + HEAD_RISE - HUNTER_REST[J.HEAD][1],
  at: -HEAD_AHEAD,
  wide: 0.122 * SEAT.size[0],
  front: 0.15 * SEAT.size[2],
  back: 0.19 * SEAT.size[2],
};
const HELM: Oval = {
  ...HELMED.skull,
  at: -HEAD_AHEAD,
  from: HELMED.skull.from - HUNTER_REST[J.HEAD][1],
};
/** How far out of the skull's oval `p` is: 1 on it, Infinity under the jaw. */
const ovalOf = (o: Oval, [x, y, z]: Vec3) =>
  y < o.from
    ? Infinity
    : Math.sqrt((x / o.wide) ** 2 + ((z - o.at) / (z < o.at ? o.front : o.back)) ** 2);

/** How far `p` is from the rod `a` to `b`; nearer than `least`, what takes it out to that is added to `push`. */
const offRod = (p: Vec3, a: Vec3, b: Vec3, least = 0, push?: Vec3): number => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const ex = p[0] - a[0],
    ey = p[1] - a[1],
    ez = p[2] - a[2];
  const t = Math.min(1, Math.max(0, (dx * ex + dy * ey + dz * ez) / (dx * dx + dy * dy + dz * dz)));
  const x = ex - t * dx,
    y = ey - t * dy,
    z = ez - t * dz;
  const far = Math.sqrt(x * x + y * y + z * z);
  if (push && far < least && far > 1e-6) {
    const k = least / far - 1;
    push[0] += x * k;
    push[1] += y * k;
    push[2] += z * k;
  }
  return far;
};

const [HEAD, CHEST] = [HUNTER_REST[J.HEAD], HUNTER_REST[J.CHEST]];
const NECK_TOP = sub([0, RODS.neck.top, -HEAD_AHEAD], HEAD);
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
/** In slices, the hair at `lod`, built once, of `parts`, the bare head's or the finished model's under its helmet (hunterRig()). */
export function* hairOf(
  lod: 0 | 1 | 2,
  parts: Record<string, number[]>,
  helmed = false,
): Slices<Hair> {
  const at = helmed ? 2 + lod : +!!lod;
  if (hairs[at]) {
    return hairs[at]!;
  }
  const vertices: number[] = [];
  const along: number[] = [];
  const firsts = new Map<string, number>();
  const first: number[] = [];
  const last = HANG.nodes - 1;
  const [foot, post, hinge] = rodsOf(HUNTER_REST, UPRIGHT);
  const trunk = helmed ? yield* trunkOf(parts) : undefined;
  const skull = helmed ? HELM : OVAL;
  const strands = helmed ? helmetStrands(lod) : kit.hunter.bareLife(lod).strands;
  yield;
  const locks: Hung[] = [];
  for (const [n, k] of strands.entries()) {
    yield;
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
      const key = `${n} ${v.slice(i, i + STRIDE)}`;
      first.push(firsts.get(key) ?? first.length);
      firsts.set(key, first[first.length - 1]);
    }
    const nodes = Array.from({ length: HANG.nodes }, (_, i) =>
      sub(k.at(k.free + ((1 - k.free) * i) / last), HEAD),
    );
    const vary = (i: number) => 1 + HANG.vary * (2 * sinHash(n * 5.3 + i) - 1);
    const [ox, oz] = [nodes[0][0], nodes[0][2]];
    const wide = Math.sqrt(ox * ox + oz * oz) || 1;
    locks.push({
      ...{ from, to: along.length, nodes },
      lie: trunk
        ? nodes.map(p =>
            clamp(clearOf(trunk, sub(p, sub(CHEST, HEAD))), HELMED.lie[0], HELMED.lie[1]),
          )
        : [],
      way: [ox / wide, oz / wide],
      mid: nodes.map((_, i) => ease(span(i / last, GIVE.mid[0], GIVE.mid[1]))),
      tip: nodes.map((_, i) => ease(span(i / last, GIVE.tip[0], GIVE.tip[1]))),
      room: nodes.map(p => [
        Math.min(1, ovalOf(skull, p)),
        Math.min(RODS.neck.radius, offRod(p, foot, NECK_TOP)),
        Math.min(RODS.post.radius, offRod(p, post, hinge)),
        !trunk && k.chest && p[2] < -0.1
          ? Math.max(0, HEAD[2] + p[2] - breastAt(p[0], HEAD[1] + p[1]))
          : Infinity,
      ]),
      cling: (k.chest ? HANG.cling.chest : HANG.cling.nape) * vary(2),
      pace: vary(3),
    });
  }
  return (hairs[at] ??= {
    vertices,
    along: Float32Array.from(along),
    first: Uint32Array.from(first),
    locks,
    skull,
    trunk,
  });
}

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
  /** How he goes, m/s in the world: the helmet's locks trail behind it. */
  going?: Vec3,
): Swing => {
  const me = was ?? { t, v: new Float64Array(FLOATS * hair.locks.length) };
  const dt = was ? t - was.t : 0;
  if (hair.trunk) {
    me.aside ??= new Float64Array(3 * HANG.nodes * hair.locks.length);
    me.due ??= new Float64Array(hair.locks.length).fill(Infinity);
    for (let n = 0; n < me.due.length; n++) {
      me.due[n] += dt;
    }
  }
  const [hx, hy, hz] = headingOf(rot[J.HEAD]);
  const turned = arc(headingOf(rot[J.CHEST])[1], hy);
  const { v } = me;
  // His speed in the heading of the head, whose locks stream back from it, and lift as he falls.
  let [side, back, fall, gust] = [0, 0, 0, 1];
  if (going && hair.trunk) {
    const [c, s] = [Math.cos(hy), Math.sin(hy)];
    const most = (x: number) => HELMED.most * Math.tanh(x / HELMED.most);
    side = most(-HELMED.drag * (c * going[0] - s * going[2]));
    back = most(HELMED.drag * (s * going[0] + c * going[2]));
    fall = most(HELMED.lift * Math.max(0, -going[1]));
    gust = 1 + HELMED.gust * Math.sqrt(going[0] ** 2 + going[1] ** 2 + going[2] ** 2);
  }
  hair.locks.forEach((lock, n) => {
    const o = FLOATS * n;
    // Its end stays with the chest it lies on as the head turns, then slides after it.
    const yielded = was ? turned + (v[o + 12] - turned) * Math.exp(-dt / lock.cling) : turned;
    v[o + 12] = yielded;
    const away = yielded - turned - HANG.keep * turned;
    const air = (k: number) =>
      gust * HANG.air[0] * drift(t, seed + 11 * n + k, HANG.air[1] * lock.pace);
    // His going, half of it felt by the upper half.
    const [gx, gz] = [back - fall * lock.way[1], side + fall * lock.way[0]];
    for (const half of [0, 1]) {
      const to = [
        HANG.stiff * hx + air(half * 3) * (1 + half) + gx * (half ? 1 : 0.5),
        hy + away * (half ? 1 : HANG.half),
        HANG.stiff * hz + air(half * 3 + 1) * (1 + half) + gz * (half ? 1 : 0.5),
      ];
      for (const k of [0, 1, 2]) {
        const i = o + 6 * half + 2 * k;
        // The end hangs from the upper half: it goes where that swings, past where it is to rest.
        let goal = to[k];
        if (half) {
          const mid =
            k === 1 ? hy + away * HANG.half : HANG.stiff * (k ? hz : hx) + 0.5 * (k ? gz : gx);
          goal += 0.6 * (v[o + 2 * k] - mid);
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
  { locks, skull: oval, trunk }: Hair,
  n: number,
  swing: Swing,
  head: number[],
  rods: Vec3[],
  chest: Quat,
  /** The head's turn in the world. */
  tilt: Quat,
  arms?: Shoulders,
): void => {
  const lock = locks[n];
  const v = swing.v;
  const o = FLOATS * n;
  // Laid over (a roll, a fall) his head has no heading to hang from: the helmet's go rigid by degrees.
  const upright = trunk
    ? ease(span(1 - 2 * (tilt[0] ** 2 + tilt[2] ** 2), HELMED.over[0], HELMED.over[1]))
    : 1;
  /** How far the half `h` is from the head on the axis `k`. */
  const off = (h: number, k: number) =>
    upright * held(k === 1 ? arc(head[1], v[o + 6 * h + 2]) : v[o + 6 * h + 2 * k] - head[k]);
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
  let pressed = false;
  for (let i = 0; i < lock.nodes.length; i++) {
    const [a, b] = [lock.mid[i] * (1 - lock.tip[i]), lock.tip[i]];
    // The lean about x then z, axis() and mul() written out: this runs for every node each frame.
    const [ha, hb, hc] = [(a * mx + b * tx) / 2, (a * mz + b * tz) / 2, (a * my + b * ty) / 2];
    const [sx, cx, sz, cz] = [Math.sin(ha), Math.cos(ha), Math.sin(hb), Math.cos(hb)];
    const lean: Quat = [sx * cz, -sx * sz, cx * sz, cx * cz];
    if (i) {
      const d = turn(lean, sub(lock.nodes[i], lock.nodes[i - 1]));
      p = [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
    }
    const [sy, cy] = [Math.sin(hc), Math.cos(hc)];
    TURNS[i] = [
      cy * lean[0] + sy * lean[2],
      cy * lean[1] + sy * lean[3],
      cy * lean[2] - sy * lean[0],
      cy * lean[3] - sy * lean[1],
    ];
    const at = turn([0, sy, 0, cy], p);
    const push: Vec3 = [0, 0, 0];
    const [skull, neck, post, breast] = lock.room[i];
    const out = ovalOf(oval, at);
    if (out < skull) {
      push[0] += at[0] * (skull / out - 1);
      push[2] += (at[2] - oval.at) * (skull / out - 1);
    }
    offRod(at, rods[0], NECK_TOP, neck, push);
    offRod(at, rods[1], rods[2], post, push);
    if (breast < Infinity) {
      // In the chest's frame, out ahead of it.
      const c = turn(chest, sub(at, rods[3]));
      const deep = c[2] + CHEST[2] - breastAt(c[0], c[1] + CHEST[1]) - breast;
      ahead.forEach((x, k) => (push[k] += x * Math.max(0, deep)));
    }
    const long = Math.sqrt(push[0] ** 2 + push[1] ** 2 + push[2] ** 2);
    const some = long > HANG.give ? HANG.give / long : 1;
    pressed ||= long > 0;
    PUSHED[i] = [push[0] * some, push[1] * some, push[2] * some];
    PLACES[i] = at;
  }
  // The rope gives as a whole where it meets something, less and less away from there: no corner.
  const last = lock.nodes.length - 1;
  for (let i = 1; pressed && i <= last; i++) {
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
  if (trunk && arms) {
    laid(trunk, arms, lock, n, swing, rods[3], chest);
  }
};

/** The nodes in the chest's frame as they would hang, x, y, z in turn, reused. */
const FREE = new Float64Array(3 * HANG.nodes);
/** The same as they lie on him. */
const LAID = new Float64Array(3 * HANG.nodes);

/** Lays PLACES on him (drape()), the chest's joint at `at` and `chest` the turn into its frame, and turns TURNS with it. */
const laid = (
  trunk: Trunk,
  arms: Shoulders,
  lock: Hung,
  n: number,
  swing: Swing,
  at: Vec3,
  chest: Quat,
): void => {
  const count = lock.nodes.length;
  for (let i = 0; i < count; i++) {
    const c = turn(chest, sub(PLACES[i], at));
    [FREE[3 * i], FREE[3 * i + 1], FREE[3 * i + 2]] = c;
  }
  const due = swing.due![n];
  drape(trunk, arms, FREE, lock.lie, count, LAID, swing.aside!, FREE.length * n, Math.min(due, 1));
  // Not seen for a while, it has already come to rest there.
  for (let i = 0; due > 1 && i < DRAPE.settle; i++) {
    drape(trunk, arms, FREE, lock.lie, count, LAID, swing.aside!, FREE.length * n, 1 / 60);
  }
  swing.due![n] = 0;
  const back = inv(chest);
  for (let i = 1; i < count; i++) {
    const p = turn(back, [LAID[3 * i], LAID[3 * i + 1], LAID[3 * i + 2]]);
    PLACES[i] = [p[0] + at[0], p[1] + at[1], p[2] + at[2]];
    // Each length turns with the rope there: from its way as it hung to its way as it lies.
    const [c, d] = [3 * i - 3, 3 * Math.min(i + 1, count - 1)];
    const [ax, ay, az] = [FREE[d] - FREE[c], FREE[d + 1] - FREE[c + 1], FREE[d + 2] - FREE[c + 2]];
    const [bx, by, bz] = [LAID[d] - LAID[c], LAID[d + 1] - LAID[c + 1], LAID[d + 2] - LAID[c + 2]];
    const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const cross = x * x + y * y + z * z;
    const w =
      ax * bx +
      ay * by +
      az * bz +
      Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));
    const l = 1 / (Math.sqrt(cross + w * w) || 1);
    const round = turn(back, [x * l, y * l, z * l]);
    TURNS[i] = mul([round[0], round[1], round[2], w * l], TURNS[i]);
  }
};

/** Each lock's nodes in the head's frame, as they hang: what the tests and the reports measure. */
export const hungNodes = (hair: Hair, pos: Vec3[], rot: Quat[], swing: Swing): Vec3[][] => {
  const [head, rods] = [headingOf(rot[J.HEAD]), rodsOf(pos, rot)];
  const chest = mul(inv(rot[J.CHEST]), rot[J.HEAD]);
  const arms = hair.trunk && shouldersOf(pos, rot, inv(rot[J.CHEST]));
  return hair.locks.map((lock, n) => {
    hang(hair, n, swing, head, rods, chest, rot[J.HEAD], arms);
    return PLACES.slice(0, lock.nodes.length).map(p => [...p] as Vec3);
  });
};

const COLUMNS = new Float64Array(12 * HANG.nodes);

/** Draws the hair on the Hunter's joints `pos` (hunterPose()) and `rot`. */
export const drawHair = (out: Out, hair: Hair, pos: Vec3[], rot: Quat[], swing: Swing): void => {
  const [head, rods] = [headingOf(rot[J.HEAD]), rodsOf(pos, rot)];
  const chest = mul(inv(rot[J.CHEST]), rot[J.HEAD]);
  const arms = hair.trunk && shouldersOf(pos, rot, inv(rot[J.CHEST]));
  const { vertices: v, along, first } = hair;
  const [hq, hp] = [rot[J.HEAD], pos[J.HEAD]];
  const start = out.length;
  const dst = room(out, v.length);
  /** Each node's turn in the world as three columns, and its place less its own turned rest place. */
  const m = COLUMNS;
  hair.locks.forEach((lock, n) => {
    hang(hair, n, swing, head, rods, chest, rot[J.HEAD], arms);
    for (let i = 0; i < HANG.nodes; i++) {
      const [x, y, z, w] = mul(hq, TURNS[i]);
      const [at, r] = [turn(hq, PLACES[i]), lock.nodes[i]];
      const e = 12 * i;
      m[e] = 1 - 2 * (y * y + z * z);
      m[e + 1] = 2 * (x * y - w * z);
      m[e + 2] = 2 * (x * z + w * y);
      m[e + 4] = 2 * (x * y + w * z);
      m[e + 5] = 1 - 2 * (x * x + z * z);
      m[e + 6] = 2 * (y * z - w * x);
      m[e + 8] = 2 * (x * z - w * y);
      m[e + 9] = 2 * (y * z + w * x);
      m[e + 10] = 1 - 2 * (x * x + y * y);
      for (let k = 0; k < 3; k++) {
        const c = e + 4 * k;
        m[c + 3] = hp[k] + at[k] - m[c] * r[0] - m[c + 1] * r[1] - m[c + 2] * r[2];
      }
    }
    for (let j = lock.from; j < lock.to; j++) {
      const o = j * STRIDE;
      const to = start + o;
      if (first[j] < j) {
        const as = start + first[j] * STRIDE;
        dst[to] = dst[as];
        dst[to + 1] = dst[as + 1];
        dst[to + 2] = dst[as + 2];
        dst[to + 3] = dst[as + 3];
        dst[to + 4] = dst[as + 4];
        dst[to + 5] = dst[as + 5];
      } else {
        const i = Math.min(HANG.nodes - 2, Math.floor(along[j]));
        const f = along[j] - i;
        const x = v[o],
          y = v[o + 1],
          z = v[o + 2],
          nx = v[o + 3],
          ny = v[o + 4],
          nz = v[o + 5];
        let l = 0;
        for (let k = 0, e = 12 * i, w = to; k < 3; k++, e += 4, w++) {
          const a = m[e] + (m[e + 12] - m[e]) * f,
            b = m[e + 1] + (m[e + 13] - m[e + 1]) * f,
            c = m[e + 2] + (m[e + 14] - m[e + 2]) * f,
            d = m[e + 3] + (m[e + 15] - m[e + 3]) * f;
          dst[w] = a * x + b * y + c * z + d;
          const n = a * nx + b * ny + c * nz;
          dst[w + 3] = n;
          l += n * n;
        }
        l = 1 / (Math.sqrt(l) || 1);
        dst[to + 3] *= l;
        dst[to + 4] *= l;
        dst[to + 5] *= l;
      }
      dst[to + 6] = v[o + 6];
      dst[to + 7] = v[o + 7];
      dst[to + 8] = v[o + 8];
      dst[to + 9] = v[o + 9];
    }
  });
  out.length = start + v.length;
};
