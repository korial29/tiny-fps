// Kazehime's cloth and hair in the wind: every chain of hers (data/joints.ts CHAINS) is a string of weights that the
// air carries and that comes back to its shape, each joint later than the one before. What it streams after is the
// wind less her own speed; it stays out of her body, of her circle and of the floor, and falls on it by its weight.
import { drift } from '../../dictator/acts/life';
import { inv } from '../../body/constants';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { axis, mul, slerp, turn } from '../../rig';
import type { Quat } from '../../rig';
import { CHAINS, JOINT as J, JOINTS } from '../data/joints';
import type { Chain } from '../data/joints';
import { fallen, solveKaze } from '../pose';
import type { Posed } from '../pose';
import { BAND, DRAPES, EDDY, GIRTH, LIES, WEIGHT } from './data';
import type { Drape } from './data';
import type { Degrees } from './posed';
import type { Hung } from './ring';

interface Strand {
  j: readonly number[];
  /** What carries it, and its root from there. */
  on: number;
  root: Vec3;
  /** Its bones at rest, their lengths, and lying on the floor. */
  bones: Vec3[];
  long: number[];
  laid: Vec3[];
  how: Drape;
  /** Kept out of her trunk and her legs; out of the circle's band. */
  clear: boolean;
  band: boolean;
  /** A panel: the ways out from her legs at each joint, and how far. */
  out?: Vec3[];
  /** Its place in the state. */
  at: number;
}
let size = 0;
const LYING = solveKaze(fallen(), [0, 0, 0], 0);
const { under } = CHAINS;
const strand = ({ j, pts }: Chain, how: Drape, more: Partial<Strand> = {}): Strand => {
  const on = JOINTS[j[0]].parent;
  const bones = j.map((_, i) => sub(pts[i + 1], pts[i]));
  const o: Strand = {
    ...{ j, on, how, bones, clear: false, band: false, at: size },
    root: sub(pts[0], JOINTS[on].at),
    long: bones.map(b => Math.hypot(...b)),
    laid: bones.map((b, i) => turn(LYING.rot[j[i]], b)),
    ...more,
  };
  size += 3 * j.length;
  return o;
};
const out = ({ pts }: Chain): Vec3[] =>
  pts.slice(1).map((p, i) => {
    const u = under.pts[i + 1];
    return [p[0] - u[0], 0, p[2] - u[2]];
  });
/** Her legs first: her robe's panels stay out of them. */
const STRANDS: readonly Strand[] = [
  strand(under, DRAPES.under),
  ...CHAINS.panels.map((c, n) => strand(c, DRAPES.panels, { out: out(c), band: n % 3 === 2 })),
  ...CHAINS.sleeves.map(c => strand(c, DRAPES.sleeves, { clear: true })),
  ...CHAINS.hair.map(c => strand(c, DRAPES.hair, { clear: true, band: true })),
  ...CHAINS.locks.map(c => strand(c, DRAPES.locks)),
  ...CHAINS.ribbons.map(c => strand(c, DRAPES.ribbons, { clear: true, band: true })),
];

/** Each weight's place in the world, and its speed from what it hangs on; each strand's root a frame ago, and its speed. */
export interface Cloth {
  p: Float64Array;
  v: Float64Array;
  root: Float64Array;
  goes: Float64Array;
  /** Set once it hangs from her. */
  hung: boolean;
}
export const cloth = (): Cloth => ({
  p: new Float64Array(size),
  v: new Float64Array(size),
  root: new Float64Array(3 * STRANDS.length),
  goes: new Float64Array(3 * STRANDS.length),
  hung: false,
});

/** What the air and the floor do to it. */
export interface Air {
  T: number;
  /** The wind, m/s, in the world. */
  wind: Vec3;
  floor: number;
  /** How much of it lies on the floor, 0 to 1. */
  laid: number;
  /** 1 while she is on it. */
  landed: number;
  ring: Hung;
}
/** How far past its range a sleeve, a ribbon or a lock of hair bends to stay out of her, degrees. */
const GIVE = 32;
/** The same for all of it on the floor, where it lies as it falls. */
const FELL = 180;
const AXES = ['x', 'y', 'z'] as const;
/** Further than that in a frame, metres, she was put there. */
const FAR = 1.5;
/** Its noise's channels, from here. */
const SEED = 2100;
/** An eddy: a slow one with two quicker on it, none a multiple of another. */
const gusty = (t: number, k: number, rate: number): number =>
  drift(t, k, rate) + 0.8 * drift(t, k + 100, 2.7 * rate) + 0.5 * drift(t, k + 200, 6.1 * rate);
/** How high her hips are as she stands. */
const HIPS = JOINTS[J.PELVIS].at[1] - 0.05;
const UP: Vec3 = [0, 1, 0];
const upright = (q: Quat): Quat => axis(UP, 2 * Math.atan2(q[1], q[3]));

/** Her trunk and her legs as thick lines: from, to, how thick at each end. */
type Limb = readonly [Vec3, Vec3, number, number];
const push = (p: Float64Array, k: number, [a, b, ra, rb]: Limb): void => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [x, y, z] = [p[k] - a[0], p[k + 1] - a[1], p[k + 2] - a[2]];
  const u = Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz)));
  const [ox, oy, oz] = [x - dx * u, y - dy * u, z - dz * u];
  const d = Math.hypot(ox, oy, oz);
  const r = ra + (rb - ra) * u;
  if (d < r && d > 1e-6) {
    const by = (r - d) / d;
    p[k] += ox * by;
    p[k + 1] += oy * by;
    p[k + 2] += oz * by;
  }
};
/** Out of the circle's band: before it, or through its middle for what already streams there. */
const pass = (p: Float64Array, k: number, { at, rot, upon }: Hung, first: boolean): void => {
  const n = turn(rot, [0, 0, 1]);
  const d: Vec3 = [p[k] - at[0], p[k + 1] - at[1], p[k + 2] - at[2]];
  const z = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
  const r: Vec3 = [d[0] - z * n[0], d[1] - z * n[1], d[2] - z * n[2]];
  const far = Math.hypot(...r);
  if (far < BAND.from || far > BAND.to || z < -BAND.off || z > 0.5) {
    return;
  }
  if (Math.abs(n[1]) > 0.5 || !upon) {
    // Turned level or edge on: to whichever side it is on.
    if (Math.abs(z) < BAND.off) {
      const by = Math.sign(z || 1) * BAND.off - z;
      [p[k], p[k + 1], p[k + 2]] = [p[k] + n[0] * by, p[k + 1] + n[1] * by, p[k + 2] + n[2] * by];
    }
  } else if (!first && far < 0.95 && z > 0.05) {
    const by = BAND.from / far - 1;
    [p[k], p[k + 1], p[k + 2]] = [p[k] + r[0] * by, p[k + 1] + r[1] * by, p[k + 2] + r[2] * by];
  } else {
    const by = z + BAND.off;
    [p[k], p[k + 1], p[k + 2]] = [p[k] - n[0] * by, p[k + 1] - n[1] * by, p[k + 2] - n[2] * by];
  }
};
const D = 180 / Math.PI;
/** The least turn that brings the bone `b` to the way `u`, degrees about x, y and z. */
const between = (b: Vec3, u: Vec3): Vec3 => {
  const c: Vec3 = [b[1] * u[2] - b[2] * u[1], b[2] * u[0] - b[0] * u[2], b[0] * u[1] - b[1] * u[0]];
  const s = Math.hypot(...c);
  if (s < 1e-9) {
    return [0, 0, 0];
  }
  const a = (Math.atan2(s, b[0] * u[0] + b[1] * u[1] + b[2] * u[2]) * D) / s;
  return [c[0] * a, c[1] * a, c[2] * a];
};

/** How deep `q` is in her, metres. */
const inside = (q: Vec3, limbs: readonly Limb[]): number => {
  const p = Float64Array.from(q);
  limbs.forEach(l => push(p, 0, l));
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
/** The strand's joints turned to its weights, each as far as its range and `more` degrees let it, the rest left to the next: where they are then. */
const bent = (
  { j, bones, at, clear }: Strand,
  p: Float64Array,
  by: Quat,
  root: Vec3,
  more: number,
  limbs: readonly Limb[],
  rot: (Quat | undefined)[],
  deg: Degrees,
): Vec3[] => {
  let on = by;
  let q = root;
  return j.map((n, i) => {
    const k = at + 3 * i;
    const turns = between(bones[i], turn(inv(on), [p[k] - q[0], p[k + 1] - q[1], p[k + 2] - q[2]]));
    const { range } = JOINTS[n];
    const bend = (give: number): [Vec3, Quat | undefined, Vec3] => {
      const most = AXES.map((a, x) => {
        const [l, m] = range[a]!;
        return Math.max(l - give, Math.min(m + give, turns[x]));
      }) as Vec3;
      const a = Math.hypot(...most);
      const own = a > 1e-6 ? axis([most[0] / a, most[1] / a, most[2] / a], a / D) : undefined;
      return [most, own, add(q, turn(own ? mul(on, own) : on, bones[i]))];
    };
    let to = bend(more);
    if (clear && inside(to[2], limbs) > 0.005) {
      // Rather bent further than through her.
      to = bend(FELL);
    }
    [deg[n], rot[n]] = to;
    on = to[1] ? mul(on, to[1]) : on;
    [p[k], p[k + 1], p[k + 2]] = q = to[2];
    return q;
  });
};

/** `c` on `dt` seconds, hung from her joints `s`; sets the chains' turns in `rot`, and their degrees in `deg`. */
export const drape = (
  c: Cloth,
  s: Posed,
  rot: (Quat | undefined)[],
  deg: Degrees,
  { T, wind, floor, laid, landed, ring }: Air,
  dt: number,
): void => {
  const { p, v } = c;
  const steps = Math.max(1, Math.min(5, Math.ceil(dt * 90)));
  const h = dt / steps;
  const low = floor + LIES;
  const wide = Math.max(laid, landed);
  const folded = Math.max(0, Math.min(1, (HIPS - s.pos[J.PELVIS][1] + floor) / 0.55));
  const legs: Vec3[] = [s.pos[J.PELVIS]];
  const limbs: Limb[] = [[s.pos[J.PELVIS], s.pos[J.NECK], GIRTH.hips, GIRTH.chest]];
  STRANDS.forEach((o, n) => {
    const { j, how, bones, long, at } = o;
    const by = s.rot[o.on];
    const root = add(s.pos[o.on], turn(by, o.root));
    // An arm turns every way: its sleeve hangs by her chest's.
    const flat = upright(o.on === J.ELBOW_R || o.on === J.ELBOW_L ? s.rot[J.CHEST] : by);
    const frame = slerp(by, flat, how.up);
    // Where each weight belongs from the one before it.
    // Down on her knees, her legs fold back under her as her hips sink.
    const lies = n ? laid : Math.max(laid, folded);
    const shape = bones.map((b, i) => {
      const a = turn(frame, b);
      const l = turn(flat, o.laid[i]);
      return [0, 1, 2].map(x => a[x] + (l[x] - a[x]) * lies) as Vec3;
    });
    if (!c.hung) {
      shape.reduce((q, d, i) => {
        const to = add(q, d);
        to.forEach((a, x) => (p[at + 3 * i + x] = a));
        return to;
      }, root);
    }
    // Carried along by its root; what its root does it feels as wind, and as a pull when that changes.
    const felt = [0, 1, 2].map(x => {
      const r = 3 * n + x;
      const by_ = c.hung ? root[x] - c.root[r] : 0;
      const now = dt > 0 && Math.abs(by_) < FAR ? by_ / dt : c.goes[r];
      const goes = c.goes[r] + (now - c.goes[r]) * (c.hung ? 1 - Math.exp(-dt * 25) : 1);
      j.forEach((_, i) => {
        p[at + 3 * i + x] += by_;
        v[at + 3 * i + x] -= goes - c.goes[r];
      });
      [c.root[r], c.goes[r]] = [root[x], goes];
      return wind[x] - goes;
    }) as Vec3;
    const speed = Math.hypot(...felt);
    const eddy = Math.min(EDDY.most, EDDY.still + EDDY.share * speed);
    // The air there, a wave that runs down it.
    const air = j.map((_, i): Vec3 => {
      const t = T - i * EDDY.lag;
      const k = eddy * (n < 7 ? EDDY.robe : 1) * (0.75 + 0.25 * i) * (1 - 0.8 * laid);
      const rate = 0.9 + 0.13 * Math.min(speed, 12);
      return [
        felt[0] + k * gusty(t, SEED + 0 + 3 * n, rate),
        felt[1] + 0.4 * k * drift(t, SEED + 1 + 3 * n, 1.3 * rate),
        felt[2] + k * gusty(t, SEED + 2 + 3 * n, rate),
      ];
    });
    const outs = o.out?.map(d => turn(upright(s.rot[J.PELVIS]), d));
    for (let q = 0; q < steps; q++) {
      let [x, y, z] = root;
      for (let i = 0; i < j.length; i++) {
        const k = at + 3 * i;
        const [ox, oy, oz] = [p[k], p[k + 1], p[k + 2]];
        const pull = how.k * how.loose ** i * (n ? 1 : 1 + 3 * folded);
        const slow = Math.exp(-(how.d + how.air + 5 * laid) * h);
        const a = air[i];
        const d = shape[i];
        v[k] = (v[k] + (pull * (x + d[0] - ox) + how.air * a[0]) * h) * slow;
        v[k + 1] =
          (v[k + 1] + (pull * (y + d[1] - oy) + how.air * a[1] - WEIGHT * laid) * h) * slow;
        v[k + 2] = (v[k + 2] + (pull * (z + d[2] - oz) + how.air * a[2]) * h) * slow;
        p[k] += v[k] * h;
        p[k + 1] += v[k + 1] * h;
        p[k + 2] += v[k + 2] * h;
        if (outs && laid < 0.95) {
          // Her robe opens over her legs, it does not go through them.
          const u = legs[i + 1];
          const w = outs[i];
          const far = Math.hypot(w[0], w[2]);
          const in_ = ((p[k] - u[0]) * w[0] + (p[k + 2] - u[2]) * w[2]) / far;
          const least = 0.84 * far * (1 - laid);
          if (in_ < least) {
            p[k] += (w[0] / far) * (least - in_);
            p[k + 2] += (w[2] / far) * (least - in_);
          }
        }
        if (o.band) {
          pass(p, k, ring, i === 0);
        }
        // As long as it is, and out of her: twice, as the one undoes some of the other.
        for (let r = 0; r < (o.clear ? 5 : 1); r++) {
          if (o.clear) {
            for (const l of limbs) {
              push(p, k, l);
            }
          }
          p[k + 1] = Math.max(p[k + 1], low);
          const [dx, dy, dz] = [p[k] - x, p[k + 1] - y, p[k + 2] - z];
          const far = long[i] / (Math.hypot(dx, dy, dz) || 1);
          [p[k], p[k + 1], p[k + 2]] = [x + dx * far, y + dy * far, z + dz * far];
          if (p[k + 1] < low) {
            // Let out along the floor, not into it.
            const fell = Math.min(long[i], y - low);
            const flat = Math.sqrt(long[i] ** 2 - fell ** 2) / (Math.hypot(dx, dz) || 1);
            [p[k], p[k + 1], p[k + 2]] = [x + dx * flat, y - fell, z + dz * flat];
          }
        }
        if (p[k + 1] < low + 0.02) {
          v[k] *= 0.8;
          v[k + 2] *= 0.8;
        }
        [x, y, z] = [p[k], p[k + 1], p[k + 2]];
        if (h > 1e-5) {
          // What stopped it takes its speed.
          v[k] = 0.35 * v[k] + (0.65 * (x - ox)) / h;
          v[k + 1] = 0.35 * v[k + 1] + (0.65 * (y - oy)) / h;
          v[k + 2] = 0.35 * v[k + 2] + (0.65 * (z - oz)) / h;
        }
      }
    }
    const most = Math.max(FELL * wide, o.clear ? GIVE : 0);
    const joints = bent(o, p, by, root, most, limbs, rot, deg);
    if (n === 0) {
      legs.push(...joints);
      const { hips, knees, hem } = GIRTH;
      limbs.push([legs[0], legs[2], hips, knees], [legs[2], legs[3], knees, hem]);
    }
  });
  c.hung = true;
};
