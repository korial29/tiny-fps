// A body that goes limp when put down: a ball at each joint of the rig (rig.ts), moved by gravity
// and its own speed, held together by the bones and the rigid hips and shoulders, kept out of the
// world (collide.ts), then read back as a pose whose joints stay inside their limits (limits.ts)
// and laid again on the balls. Client side only: the host never sees it. Pure, no DOM.
import type { World } from '../../shared/world';
import { MARGIN, RADII } from '../footing';
import type { Vec3 } from '../mesh';
import { JOINT as J, JOINTS, PARENT, RESTS, axis, mul, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import { around, collide } from './collide';
import { limit } from './limits';

/** A limp body. */
export interface Rag {
  /** Each joint now, and its speed, metres and metres a second. */
  x: Vec3[];
  v: Vec3[];
  /** The pose as last read off the balls: each joint's local rotation, the pelvis's in the world. */
  rot: Quat[];
  /** The rest offsets of its build. */
  rest: Vec3[];
  /** The rest length of each of LINKS. */
  len: number[];
  /** Seconds it has lain still: past SLEEP it is no longer moved. Seconds since it went limp. */
  still: number;
  age: number;
  /** Seconds its trunk has rested on something, and whether it did at the last step: see SETTLE. */
  down: number;
  laid: boolean;
  /**
   * The joints of the limbs cut off (limbs.ts): they weigh nothing, hold nothing and touch
   * nothing; laid on the pose still, but not drawn. `mass` is each joint's weight then, and `total` theirs.
   */
  off: boolean[];
  mass: number[];
  total: number;
}

/** Gravity, m/s². */
const G = 9.8;
/** The longest step, s: a frame is cut into as many. */
const STEP = 1 / 120;
/** Passes of the bones and the world each step. */
const PASSES = 8;
/** The share of its speed a ball keeps each second in the air, and on the ground across it. */
const AIR = 0.6;
const RUB = 0.05;
/** How fast, per second, the joints' speeds come together: a limp body's limbs flail less than its own weight would have them. */
const LIMP = 2.5;
/** Under this speed, m/s, a body lies still; it sleeps after SLEEP s of it. */
const REST_SPEED = 0.15;
const SLEEP = 0.4;
/**
 * Seconds down before it stiffens: its speed dies out over the next STIFF seconds, and it sleeps
 * at the end whatever it does. The bones and the limits never quite agree, and a body left to them
 * crawls on the floor. Only a body down stiffens or sleeps, its trunk resting on something: counted
 * from when it went limp, a body thrown far slowed in the air and froze there, or on its head or
 * its feet before it had tipped over.
 */
const SETTLE = 1;
const STIFF = 2;
/** Seconds limp after which it sleeps wherever it is: a body wedged upright that nothing tips over. */
const LONGEST = 15;
/** A body is down when its weight is no higher than this over what it rests on, metres. */
const LOW = 0.35;
/**
 * The least lean a body held up tips over with, as a share of its height: one stood dead upright
 * on its head or its feet goes over too.
 */
const LEAN = 0.3;
/** The fastest a joint is let go with, m/s: a body not drawn for a while has stale places. */
const FASTEST = 12;

/** How heavy each joint's share of the body is, kg: the trunk and the thighs carry most. */
const MASS = [12, 8, 10, 2, 5, 1.5, 3, 2, 0.6, 1.5, 3, 2, 0.6, 8, 4, 1, 0.3, 8, 4, 1, 0.3];
const W = MASS.map(m => 1 / m);
const TOTAL = MASS.reduce((a, b) => a + b, 0);

/** The joints that keep their distances to one another: the hips' and the shoulders'. */
const HIPS: number[] = [J.PELVIS, J.SPINE, J.THIGH_L, J.THIGH_R];
const SHOULDERS: number[] = [J.CHEST, J.NECK, J.CLAVICLE_L, J.CLAVICLE_R, J.ARM_L, J.ARM_R];
const pairs = (js: number[]) => js.flatMap((a, i) => js.slice(i + 1).map(b => [a, b]));
const LINKS: number[][] = [
  ...PARENT.flatMap((p, j) => (p < 0 || (HIPS.includes(j) && HIPS.includes(p)) ? [] : [[p, j]])),
  ...pairs(HIPS),
  ...pairs(SHOULDERS).filter(([a, b]) => !(PARENT[b] == a && SHOULDERS.includes(a))),
];

/**
 * The hips and the shoulders are flat (rig.ts: every rest offset in them has z 0), and lengths
 * alone do not keep four joints in a plane: a hip sagged under its leg as freely as the leg fell,
 * so the leg never turned about it and stayed raised over a body lying down. Each of these four
 * is kept flat.
 */
const FLAT: number[][] = [
  [J.PELVIS, J.SPINE, J.THIGH_L, J.THIGH_R],
  [J.CHEST, J.NECK, J.ARM_L, J.ARM_R],
];

/** The child that each joint's bone points at; -1 at the ends, which keep their local rotation. */
const CHILD = Array.from({ length: JOINTS }, (_, j) => PARENT.indexOf(j));

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const inv = ([x, y, z, w]: Quat): Quat => [-x, -y, -z, w];
/** The shortest turn taking the direction a onto b. */
const arc = (a: Vec3, b: Vec3): Quat => {
  const [u, v] = [unit(a), unit(b)];
  const c = cross(u, v);
  const q: Quat = [c[0], c[1], c[2], 1 + dot(u, v)];
  const n = Math.hypot(...q);
  return n < 1e-6 ? [0, 0, 0, 1] : (q.map(t => t / n) as Quat);
};

/**
 * The turn of a frame whose right is along `x` and whose up is near `up`: the rest frame of the
 * hips and of the shoulders is the world's (the rest pose faces -z), so this is their rotation.
 */
const frame = (x: Vec3, up: Vec3): Quat => {
  const X = unit(x);
  const Z = unit(cross(X, up));
  const Y = cross(Z, X);
  // The matrix [X Y Z] (columns) as a quaternion.
  const [m00, m11, m22] = [X[0], Y[1], Z[2]];
  const tr = m00 + m11 + m22;
  let q: Quat;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4];
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s];
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s];
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s];
  }
  const n = Math.hypot(...q);
  return q.map(t => t / n) as Quat;
};

/** Brings the four joints `f` back into one plane, the lighter ones moved the most. */
const flatten = (x: Vec3[], [a, b, c, d]: number[]) => {
  const [p, q, s] = [sub(x[b], x[a]), sub(x[c], x[a]), sub(x[d], x[a])];
  const gb = cross(q, s);
  const gc = cross(s, p);
  const gd = cross(p, q);
  const ga: Vec3 = [-gb[0] - gc[0] - gd[0], -gb[1] - gc[1] - gd[1], -gb[2] - gc[2] - gd[2]];
  const sum = W[a] * dot(ga, ga) + W[b] * dot(gb, gb) + W[c] * dot(gc, gc) + W[d] * dot(gd, gd);
  if (sum < 1e-12) {
    return;
  }
  // Six times the volume the four span: none when they are flat.
  const k = -dot(p, gb) / sum;
  const g = [ga, gb, gc, gd];
  [a, b, c, d].forEach((j, n) => {
    for (let i = 0; i < 3; i++) {
      x[j][i] += k * W[j] * g[n][i];
    }
  });
};

/**
 * A body let go from the skeleton `s` (as drawn) moving at `v` (each joint, m/s), struck with
 * `kick` (m/s, most of it on the trunk and the head).
 */
export const ragdoll = (s: { pos: Vec3[]; rot: Quat[] }, v: Vec3[], kick: Vec3, build = 0): Rag => {
  const rot = s.rot.map((q, j) => (j ? mul(inv(s.rot[PARENT[j]]), q) : q));
  const rest = RESTS[build] ?? RESTS[0];
  // The rest pose's joints: every rotation the identity, so the offsets add up.
  const at: Vec3[] = [rest[0]];
  for (let j = 1; j < JOINTS; j++) {
    at[j] = at[PARENT[j]].map((t, i) => t + rest[j][i]) as Vec3;
  }
  const upper: number[] = [J.SPINE, J.CHEST, J.NECK, J.HEAD];
  return {
    x: s.pos.map(p => [...p] as Vec3),
    v: v.map((u, j) => {
      const k = upper.includes(j) ? 1 : j == J.PELVIS ? 0.6 : 0.35;
      const w = u.map((t, i) => t + kick[i] * k) as Vec3;
      const n = Math.hypot(...w);
      return n > FASTEST ? (w.map(t => (t * FASTEST) / n) as Vec3) : w;
    }),
    rot,
    rest,
    len: LINKS.map(([a, b]) => Math.hypot(...sub(at[a], at[b]))),
    still: 0,
    age: 0,
    down: 0,
    laid: false,
    off: MASS.map(() => false),
    mass: [...MASS],
    total: TOTAL,
  };
};

/** Reads the pose off the balls, inside the limits, and lays the balls back on it. */
const project = (r: Rag) => {
  const { x, rot, rest } = r;
  const world: Quat[] = [];
  world[0] = rot[0] = frame(sub(x[J.THIGH_R], x[J.THIGH_L]), sub(x[J.SPINE], x[J.PELVIS]));
  for (let j = 1; j < JOINTS; j++) {
    const up = world[PARENT[j]];
    let w: Quat;
    if (j == J.CHEST) {
      w = frame(sub(x[J.ARM_R], x[J.ARM_L]), sub(x[J.NECK], x[J.CHEST]));
    } else {
      w = mul(up, rot[j]);
      const c = CHILD[j];
      if (c >= 0) {
        w = mul(arc(turn(w, rest[c]), sub(x[c], x[j])), w);
      }
    }
    rot[j] = limit(j, mul(inv(up), w));
    world[j] = mul(up, rot[j]);
  }
  // Laid again from the pelvis, then moved so that the body's weight stays where it was.
  const at: Vec3[] = [x[0]];
  for (let j = 1; j < JOINTS; j++) {
    const o = turn(world[PARENT[j]], rest[j]);
    const f = at[PARENT[j]];
    at[j] = [f[0] + o[0], f[1] + o[1], f[2] + o[2]];
  }
  const shift = [0, 0, 0];
  for (let j = 0; j < JOINTS; j++) {
    for (let i = 0; i < 3; i++) {
      shift[i] += ((x[j][i] - at[j][i]) * r.mass[j]) / r.total;
    }
  }
  at.forEach((p, j) => p.forEach((t, i) => (x[j][i] = t + shift[i])));
};

/**
 * Tips over a body held up by the joints `lying`: turned about them the way its weight leans, as
 * a whole. Pushed back out of the floor as a whole (step()), it stands on its head, its knees or
 * its feet as a block would, and the bones alone do not bring it down. Returns whether it is down:
 * its weight low over what it rests on.
 */
const tip = (r: Rag, lying: boolean[], radii: number[], h: number): boolean => {
  const { x, v } = r;
  const c = [0, 0, 0];
  const p = [0, 0, 0];
  let floor = 0;
  let n = 0;
  for (let j = 0; j < JOINTS; j++) {
    for (let i = 0; i < 3; i++) {
      c[i] += (x[j][i] * r.mass[j]) / r.total;
      p[i] += lying[j] ? x[j][i] : 0;
    }
    floor += lying[j] ? x[j][1] - radii[j] : 0;
    n += lying[j] ? 1 : 0;
  }
  if (!n) {
    return false;
  }
  const laid = c[1] - floor / n < LOW;
  let [ox, oz] = [c[0] - p[0] / n, c[2] - p[2] / n];
  if (Math.hypot(ox, oz) < 1e-4) {
    // Dead upright: over its own front.
    [ox, oz] = [x[J.CHEST][2] - x[J.SPINE][2] || 1, x[J.SPINE][0] - x[J.CHEST][0]];
  }
  const far = Math.hypot(ox, oz);
  [ox, oz] = [ox / far, oz / far];
  // About the joint it rests on that is furthest the way its weight leans: past it, nothing
  // holds the weight up.
  let at = -1;
  for (let j = 0; j < JOINTS; j++) {
    if (lying[j] && (at < 0 || x[j][0] * ox + x[j][2] * oz > x[at][0] * ox + x[at][2] * oz)) {
      at = j;
    }
  }
  const q = x[at];
  const up = c[1] - q[1];
  let lean = (c[0] - q[0]) * ox + (c[2] - q[2]) * oz;
  // A body down turns only when its weight is past what it rests on (laid on its heels alone, it
  // hung level over the floor); one held up goes over whatever it stands on.
  if (laid ? lean <= 0 : up <= 0) {
    return laid;
  }
  lean = laid ? lean : Math.max(lean, LEAN * up);
  const turn = (G * lean * h) / (lean * lean + up * up);
  // ω × (x - q), ω flat and across the lean.
  for (let j = 0; j < JOINTS; j++) {
    const along = (x[j][0] - q[0]) * ox + (x[j][2] - q[2]) * oz;
    // Down, what is past them only: the rest lies on the floor, and its limbs would be lifted.
    if (!r.off[j] && !(laid && along <= 0)) {
      const high = x[j][1] - q[1];
      v[j][0] += turn * ox * high;
      v[j][1] -= turn * along;
      v[j][2] += turn * oz * high;
    }
  }
  return laid;
};

const SOLES: number[] = [J.TOE_L, J.TOE_R];
/** How far the heel reaches from the ankle, metres. */
const HEEL = 0.1;
/** How far the seat reaches from a hip: a body sat on the floor went 4 cm under on the hips' own balls. */
const SEAT = 0.18;

/** Moves the body `dt` seconds on: `floor`, the height under it when there is no world. */
export const step = (r: Rag, dt: number, w: World | undefined, floor: number) => {
  if (r.still > SLEEP || r.down > SETTLE + STIFF || r.age > LONGEST) {
    return;
  }
  r.age += dt;
  const { x, v } = r;
  const n = Math.min(Math.ceil(dt / STEP), 6);
  const h = dt / n;
  const boxes = w ? around(w, x[0], 2.2) : [];
  const was = x.map(p => [...p] as Vec3);
  // As footing() keeps a body out of the floor: the armour stands MARGIN off the skin, but at the
  // soles' points. The ankle's ball takes in the heel: a foot tipped up on it went 10 cm under.
  const radii = RADII.map((t, j) =>
    j == J.FOOT_L || j == J.FOOT_R
      ? HEEL
      : j == J.THIGH_L || j == J.THIGH_R
        ? SEAT
        : Math.max(t, 0.04) + (SOLES.includes(j) ? 0 : MARGIN),
  );
  for (let k = 0; k < n; k++) {
    const stiff = r.laid ? Math.min(Math.max((r.down - SETTLE) / STIFF, 0), 1) : 0;
    const air = Math.pow(AIR, h) * Math.pow(0.002, h * stiff);
    const mean = [0, 0, 0];
    for (let j = 0; j < JOINTS; j++) {
      for (let i = 0; i < 3; i++) {
        mean[i] += (v[j][i] * r.mass[j]) / r.total;
      }
    }
    const pull = 1 - Math.exp(-LIMP * h);
    for (let j = 0; j < JOINTS; j++) {
      for (let i = 0; i < 3; i++) {
        v[j][i] += (mean[i] - v[j][i]) * pull;
      }
      was[j] = [...x[j]] as Vec3;
      // A joint cut off does not move of itself: laid on the pose (project()), it stays where the
      // bones hold it. Left to fall, it was read as where the shoulders or the neck point, and
      // turned the trunk on its own.
      if (r.off[j]) {
        v[j] = [0, 0, 0];
        continue;
      }
      v[j][1] -= G * h;
      for (let i = 0; i < 3; i++) {
        v[j][i] *= air;
        x[j][i] += v[j][i] * h;
      }
    }
    const lying: boolean[] = [];
    for (let pass = 0; pass < PASSES; pass++) {
      for (let l = 0; l < LINKS.length; l++) {
        const [a, b] = LINKS[l];
        if (r.off[a] || r.off[b]) {
          continue;
        }
        const want = r.len[l];
        const d = sub(x[b], x[a]);
        const len = Math.hypot(...d) || 1e-6;
        const e = (len - want) / len / (W[a] + W[b]);
        for (let i = 0; i < 3; i++) {
          x[a][i] += d[i] * e * W[a];
          x[b][i] -= d[i] * e * W[b];
        }
      }
      for (const f of FLAT) {
        if (!f.some(j => r.off[j])) {
          flatten(x, f);
        }
      }
      for (let j = 0; j < JOINTS; j++) {
        lying[j] = (!r.off[j] && collide(x[j], was[j], radii[j], boxes, w, floor)) || !!lying[j];
      }
    }
    // The speed is what the step did, the floor's rub taken off it across the floor. Laying the
    // balls on the limited pose may move a joint further than the bones did: it gains no speed
    // from that (the body fed itself and bounced), so each joint goes no faster than before it.
    const before = v.map((_, j) => Math.min(Math.hypot(...sub(x[j], was[j])) / h, FASTEST));
    project(r);
    // Out of the floor and the walls as a whole, and the push gives no speed. Pushed out one by
    // one, a foot the limits lay under the floor (the ankle bent no further) was no longer where
    // the pose draws it, and the bones pulled the body up off it, faster every step.
    const laid = x.map(p => [...p] as Vec3);
    const lo: Vec3 = [0, 0, 0];
    const hi: Vec3 = [0, 0, 0];
    const pushed: boolean[] = [];
    for (let j = 0; j < JOINTS; j++) {
      if (r.off[j]) {
        continue;
      }
      const p: Vec3 = [...x[j]] as Vec3;
      lying[j] = collide(p, was[j], radii[j], boxes, w, floor) || lying[j];
      pushed[j] = p[1] > x[j][1];
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], p[i] - x[j][i]);
        hi[i] = Math.max(hi[i], p[i] - x[j][i]);
      }
    }
    // What the body is pushed back by stops as much of each joint's way into the floor or the
    // wall, and turns none of it back. Left whole, the way down of a body held up by its head
    // or its feet grew every step, its trunk never touching anything: it stood there, then
    // leapt when another joint met the floor.
    let fast = 0;
    for (let j = 0; j < JOINTS; j++) {
      const rub = lying[j] ? Math.pow(RUB, h) : 1;
      for (let i = 0; i < 3; i++) {
        x[j][i] += lo[i] + hi[i];
        const went = laid[j][i] - was[j][i];
        const s = lo[i] + hi[i];
        const kept = went * s < 0 ? (Math.abs(s) < Math.abs(went) ? went + s : 0) : went;
        v[j][i] = (kept / h) * (i == 1 ? 1 : rub);
      }
      if (pushed[j] && v[j][1] < 0) {
        v[j][1] = 0;
      }
      const n = Math.hypot(...v[j]);
      if (n > before[j]) {
        v[j] = v[j].map(t => (t * before[j]) / n) as Vec3;
      }
      fast = r.off[j] ? fast : Math.max(fast, Math.min(n, before[j]));
    }
    r.laid = tip(r, lying, radii, h);
    r.down += r.laid ? h : 0;
    r.still = r.laid && fast < REST_SPEED ? r.still + h : 0;
  }
};

/**
 * The pose the body lies in, from the feet origin `at` (already lowered `sink` into the floor, as
 * stance() lowers it) and turned by `yaw` as the rig wants: the body goes `sink` down with it.
 */
export const posed = (r: Rag, at: Vec3, yaw: number, sink: number): Pose => {
  const Y = axis([0, 1, 0], yaw);
  const local = turn(inv(Y), sub(r.x[0], at));
  return {
    at,
    yaw,
    hips: [local[0] - r.rest[0][0], local[1] - sink - r.rest[0][1], local[2] - r.rest[0][2]],
    rot: r.rot.map((q, j) => (j ? q : mul(inv(Y), q))),
    rest: r.rest,
  };
};

/** Takes off the joint `j` and every joint under it: a limb cut off. */
export const detach = (r: Rag, j: number) => {
  for (let k = j; k < JOINTS; k++) {
    let up = k;
    while (up > j) {
      up = PARENT[up];
    }
    if (up == j && !r.off[k]) {
      r.off[k] = true;
      r.total -= r.mass[k];
      r.mass[k] = 0;
    }
  }
};
