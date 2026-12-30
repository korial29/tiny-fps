// The gulls' life: circling by banked turns, a glide and a few beats when it has sunk; standing about; taking off
// from what frightens them, flying round and landing somewhere else. A small state each, stepped without allocating.
import { rng } from '../../../shared/maths/rng';
import type { World } from '../../../shared/world';
import { GULL } from '../data';
import type { Habitat } from '../data';
import type { Perch } from '../perches';
import { ahead, ease, lim, wrap } from '../solid';
import type { Fear } from './fear';

export const MODE = { STAND: 0, RISE: 1, FLY: 2, LAND: 3 } as const;
const G = 9.81;
/** Samples of a way in or out checked against the solids. */
const CHECKS = 8;
/** Ways out tried, by how far each turns from straight away. */
const TURNS = [0, 0.45, -0.45, 0.9, -0.9, 1.5, -1.5, 2.2, -2.2, 3.1];

/** A cubic from one place and speed to another, in `T` seconds: where it is and how fast at the share s. */
const curve = {
  p: new Float64Array(3),
  v: new Float64Array(3),
  at(g: Gull, s: number) {
    const s2 = s * s;
    const s3 = s * s * s;
    const T = g.T;
    for (let i = 0; i < 3; i++) {
      const a = g.a[i];
      const b = g.b[i];
      const m = g.va[i] * T;
      const n = g.vb[i] * T;
      this.p[i] =
        (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) * b + (s3 - s2) * n;
      this.v[i] =
        ((6 * s2 - 6 * s) * (a - b) + (3 * s2 - 4 * s + 1) * m + (3 * s2 - 2 * s) * n) / T;
    }
  },
};

const born = (i: number, r: () => number) => ({
  mode: MODE.FLY as number,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  speed: GULL.speed as number,
  yaw: 0,
  bank: 0,
  pitch: 0,
  /** The beats: how strong now (0 a glide), where in one, and the seconds left of a burst. */
  flap: 0,
  phase: 6 * r(),
  burst: 0,
  /** The wings folded and the legs down, 0 to 1. */
  fold: 0,
  legs: 0,
  /** Its look: where the head is turned, where it goes next and when. */
  head: 0,
  nod: 0,
  look: 0,
  dip: 0,
  glance: r(),
  /** Its own: size, pace, side it circles, height and radius over its flock's, grey. */
  size: 0.92 + 0.16 * r(),
  pace: 0.88 + 0.24 * r(),
  side: (i * 7) % 5 === 0 ? -1 : 1,
  /** Seconds till it circles the other way. */
  swap: 15 + 40 * r(),
  /** Seconds it turns away from a solid still, and to which side. */
  shun: 0,
  hard: 0,
  off: 1,
  dh: (i % 5) * 1.7 - 3 + 1.5 * r(),
  dr: 0.72 + 0.55 * r(),
  tone: 0.9 + 0.14 * r(),
  seed: 100 * r(),
  flock: 0,
  /** The perch it stands on or lands at, -1 in the air; seconds till it moves on; seconds till it takes fright, under 0 none. */
  perch: -1,
  wait: 0,
  alarm: -1,
  /** The way in or out: its ends, their speeds, its length in seconds and the seconds gone. */
  a: new Float64Array(3),
  b: new Float64Array(3),
  va: new Float64Array(3),
  vb: new Float64Array(3),
  T: 1,
  t: 0,
});
export type Gull = ReturnType<typeof born>;

export const createGulls = (
  w: World,
  h: Habitat,
  perches: readonly Perch[],
  flying: number,
  standing: number,
  fear: Fear,
) => {
  const r = rng(4127);
  const span = ([lo, hi]: readonly [number, number] | readonly number[]) => lo + (hi - lo) * r();
  const taken = perches.map(() => false);
  const list: Gull[] = [];
  /** How many stand or are about to. */
  let down = 0;
  let turn = 0;

  const stand = (g: Gull, k: number) => {
    g.mode = MODE.STAND;
    g.perch = k;
    const p = perches[k];
    g.x = p.x;
    g.y = p.y + GULL.foot * g.size;
    g.z = p.z;
    g.wait = span(GULL.stands);
    g.alarm = -1;
    g.vy = 0;
  };
  const count = Math.min(standing, perches.length);
  const flown = h.flocks.map(() => 0);
  for (let i = 0; i < flying + count; i++) {
    const g = born(i, r);
    if (i >= count) {
      // The flock furthest from its share.
      let least = Infinity;
      for (let k = 0; k < h.flocks.length; k++) {
        const full = (flown[k] + 0.5) / h.flocks[k].share;
        if (full < least) {
          least = full;
          g.flock = k;
        }
      }
      flown[g.flock]++;
    }
    const f = h.flocks[g.flock];
    if (i < count) {
      // In turn over the parties, two or three of each: neighbours look about the same way, into the wind.
      const k = Math.floor((i * perches.length) / count);
      taken[k] = true;
      down++;
      stand(g, k);
      g.fold = g.legs = 1;
      g.yaw = 1.1 + 1.5 * (r() - 0.5);
    } else {
      const a = 6.283 * ((i * 0.618) % 1);
      const R = f.wide * g.dr;
      g.x = f.at[0] + R * Math.cos(a);
      g.z = f.at[1] + f.long * R * Math.sin(a);
      g.y = f.high + f.spread * g.dh;
      // Along its circle, which its side runs one way or the other.
      g.yaw = Math.atan2(g.side * Math.sin(a), -g.side * Math.cos(a));
      g.wait = span(GULL.aloft) * (0.5 + 2 * r());
    }
    list.push(g);
  }

  /** Whether the way laid in g meets no solid, its last share `end` left out. */
  const clear = (g: Gull, from: number, end: number) => {
    let [px, py, pz] = [0, 0, 0];
    for (let k = 0; k <= CHECKS; k++) {
      curve.at(g, from + ((end - from) * k) / CHECKS);
      const [x, y, z] = curve.p;
      if (k) {
        const l = Math.hypot(x - px, y - py, z - pz);
        if (ahead(w, px, py, pz, x - px, y - py, z - pz, l, 0.35) < l - 1e-3) {
          return false;
        }
      }
      px = x;
      py = y;
      pz = z;
    }
    return true;
  };
  /** Off its perch, away from (x, z). */
  const rise = (g: Gull, x: number, z: number) => {
    const away = Math.atan2(-(g.x - x), -(g.z - z)) + 0.7 * (r() - 0.5);
    g.a[0] = g.x;
    g.a[1] = g.y;
    g.a[2] = g.z;
    for (let k = 0; k < TURNS.length; k++) {
      const yaw = away + TURNS[k];
      const dx = -Math.sin(yaw);
      const dz = -Math.cos(yaw);
      const far = 13 + 5 * r();
      const up = k < TURNS.length - 1 ? 4.5 + 2.5 * r() : 14;
      g.va[0] = dx * 1.6;
      g.va[1] = 2.4;
      g.va[2] = dz * 1.6;
      g.b[0] = g.x + dx * far;
      g.b[1] = g.y + up;
      g.b[2] = g.z + dz * far;
      g.vb[0] = dx * 8;
      g.vb[1] = 1.4;
      g.vb[2] = dz * 8;
      g.T = far / 5.4;
      if (clear(g, 0.06, 1)) {
        break;
      }
    }
    g.mode = MODE.RISE;
    g.t = 0;
    if (g.perch >= 0) {
      taken[g.perch] = false;
      g.perch = -1;
      down--;
    }
    // The others near it leave with it, each in its own time.
    for (const o of list) {
      if (o.mode === MODE.STAND && o.alarm < 0) {
        const d = (o.x - g.x) ** 2 + (o.z - g.z) ** 2;
        if (d < GULL.startles ** 2) {
          o.alarm = 0.15 + 0.12 * Math.sqrt(d) + 0.5 * r();
        }
      }
    }
  };
  /** Tries to land at the perch k from where it flies. */
  const land = (g: Gull, k: number) => {
    const p = perches[k];
    const dx = p.x - g.x;
    const dz = p.z - g.z;
    const d = Math.hypot(dx, dz);
    if (d < 18 || d > 60 || Math.abs(wrap(Math.atan2(-dx, -dz) - g.yaw)) > 0.9) {
      return;
    }
    g.a[0] = g.x;
    g.a[1] = g.y;
    g.a[2] = g.z;
    g.va[0] = -Math.sin(g.yaw) * g.speed;
    g.va[1] = g.vy;
    g.va[2] = -Math.cos(g.yaw) * g.speed;
    g.b[0] = p.x;
    g.b[1] = p.y + GULL.foot * g.size;
    g.b[2] = p.z;
    g.vb[0] = (dx / d) * 1.1;
    g.vb[1] = -0.7;
    g.vb[2] = (dz / d) * 1.1;
    g.T = Math.hypot(d, g.y - p.y) / 5.6;
    if (clear(g, 0, 0.93)) {
      g.mode = MODE.LAND;
      g.t = 0;
      g.perch = k;
      taken[k] = true;
      down++;
    }
  };
  const beat = (g: Gull, dt: number, to: number, rate = 1) => {
    g.flap += (to - g.flap) * ease(to > g.flap ? 5 : 2.6, dt);
    g.phase += dt * 6.2832 * GULL.beat * g.pace * rate;
  };
  /** On its way in or out: its place on the curve, and the way it turns there. */
  const follow = (g: Gull, dt: number) => {
    g.t += dt;
    const s = Math.min(g.t / g.T, 1);
    curve.at(g, s);
    g.x = curve.p[0];
    g.y = curve.p[1];
    g.z = curve.p[2];
    const vx = curve.v[0];
    const vy = curve.v[1];
    const vz = curve.v[2];
    g.vy = vy;
    const flat = Math.hypot(vx, vz);
    g.speed = Math.hypot(flat, vy);
    if (flat > 0.4) {
      const by = wrap(Math.atan2(-vx, -vz) - g.yaw) * ease(7, dt);
      g.yaw += by;
      const lean = lim(Math.atan((flat * by) / Math.max(dt, 1e-3) / G), GULL.bank);
      g.bank += (lean - g.bank) * ease(5, dt);
    }
    return s;
  };

  /** Metres free before it, `by` radians to its left. */
  const open = (g: Gull, by: number) =>
    ahead(w, g.x, g.y, g.z, -Math.sin(g.yaw + by), g.vy / 9, -Math.cos(g.yaw + by), 26, 1.2);

  const fly = (g: Gull, i: number, dt: number, now: number) => {
    const f = h.flocks[g.flock];
    const n = g.seed;
    // The flock's middle drifts, its circle breathes and each gull has its own: no two laps alike.
    const cx = f.at[0] + 9 * Math.sin(now * 0.021 + g.flock * 2) + 4 * Math.sin(now * 0.053 + n);
    const cz = f.at[1] + 13 * Math.sin(now * 0.017 + g.flock) + 5 * Math.sin(now * 0.047 + 2 * n);
    const R =
      f.wide * g.dr * (1 + 0.2 * Math.sin(now * 0.09 + n) + 0.1 * Math.sin(now * 0.23 + 3 * n));
    g.swap -= dt;
    if (g.swap < 0) {
      g.swap = 18 + 45 * r();
      g.side = -g.side;
    }
    const a = Math.atan2((g.z - cz) / f.long, g.x - cx) + (g.side * 0.65) / Math.sqrt(f.long);
    const to = Math.atan2(-(cx + R * Math.cos(a) - g.x), -(cz + f.long * R * Math.sin(a) - g.z));
    let lean = lim(wrap(to - g.yaw) * 0.95, GULL.bank) + 0.05 * Math.sin(now * 0.8 + n);
    const wave = 2.2 * Math.sin(now * 0.061 + n) + 1.3 * Math.sin(now * 0.17 + 2 * n);
    let want = f.high + f.spread * (g.dh + wave);
    // One of them a frame looks where it goes, and what is in its way it turns from for a while, to the freer side, climbing.
    const room = i === turn || g.shun > 0 ? open(g, 0) : 26;
    if (room < 26) {
      if (g.shun <= 0) {
        g.off = open(g, 0.7) > open(g, -0.7) ? 1 : -1;
      }
      g.shun = 1.3;
      g.burst = Math.max(g.burst, 1.6);
    }
    if (g.shun > 0) {
      g.shun -= dt;
      want = Math.max(want, g.y + 4);
      // The nearer, the harder.
      g.hard = Math.max(g.hard - 0.4 * dt, Math.min(1, 9 / Math.max(room, 1)));
      lean = (1.15 + 0.6 * g.hard) * GULL.bank * g.off;
    }
    g.burst -= dt;
    if (g.burst <= 0 && (g.y < want - GULL.slack || r() < dt * 0.05)) {
      g.burst = 0.9 + 2.4 * r();
    }
    if (g.y > want + 1.2) {
      g.burst = 0;
    }
    const beats = g.burst > 0;
    const vy = beats
      ? GULL.climb * (g.shun > 0 ? 2.4 : 1)
      : g.y > want + 4
        ? -1.5
        : -GULL.sink * g.pace;
    g.vy += (vy - g.vy) * ease(1.4, dt);
    const pace = GULL.speed * g.pace * (1 - 0.12 * g.vy) * (1 + 0.06 * Math.sin(now * 0.31 + n));
    g.speed += (pace - g.speed) * ease(0.9, dt);
    g.bank += (lean - g.bank) * ease(GULL.roll, dt);
    // A turn as a bank gives it.
    g.yaw += ((G * Math.tan(g.bank)) / Math.max(g.speed, 5)) * dt;
    g.x -= Math.sin(g.yaw) * g.speed * dt;
    g.z -= Math.cos(g.yaw) * g.speed * dt;
    g.y += g.vy * dt;
    g.pitch += (0.05 + 0.08 * g.vy - g.pitch) * ease(3, dt);
    beat(g, dt, beats ? 1 : 0);
    g.fold += (0 - g.fold) * ease(6, dt);
    g.legs += (0 - g.legs) * ease(2, dt);
    g.wait -= dt;
    if (g.wait < 0 && down < count) {
      const k = Math.floor(r() * perches.length);
      if (!taken[k] && !fear.within(perches[k].x, perches[k].y, perches[k].z, GULL.away)) {
        land(g, k);
      }
    }
  };

  const step = (dt: number, now: number) => {
    turn = (turn + 1) % list.length;
    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      g.glance -= dt;
      if (g.glance < 0) {
        g.glance = 0.5 + 3.5 * r() * r() + (g.mode === MODE.STAND ? 0 : 2);
        const wide = g.mode === MODE.STAND ? 1.15 : 0.35;
        g.look = wide * (2 * r() - 1);
        g.dip = g.mode === MODE.STAND && r() < 0.18 ? -0.5 : 0.16 * (r() - 0.4);
      }
      // A bird's head goes there at once and holds.
      g.head += (g.look - g.head) * ease(15, dt);
      g.nod += (g.dip - g.nod) * ease(9, dt);
      if (g.mode === MODE.STAND) {
        g.wait -= dt;
        g.pitch += (0.02 * Math.sin(now * 1.1 * g.pace + g.seed) - g.pitch) * ease(6, dt);
        g.bank += (0 - g.bank) * ease(8, dt);
        g.flap += (0 - g.flap) * ease(6, dt);
        g.phase += dt * 9 * g.flap;
        g.legs = 1;
        if (g.alarm < 0) {
          const d = fear.reach(g.x, g.y, g.z);
          if (d < GULL.shy * g.pace) {
            g.alarm = 0.08 + 0.4 * r();
          } else if (g.wait < 0) {
            rise(g, g.x + r() - 0.5, g.z + r() - 0.5);
            continue;
          }
          g.fold += (1 - g.fold) * ease(5, dt);
        } else {
          // Up on its legs, its wings half out, then off.
          g.alarm -= dt;
          g.look = g.dip = 0;
          if (g.alarm < 0.14) {
            g.fold += (0.55 - g.fold) * ease(9, dt);
          }
          if (g.alarm <= 0) {
            rise(g, fear.x, fear.z);
          }
        }
      } else if (g.mode === MODE.RISE) {
        const s = follow(g, dt);
        g.fold += (0 - g.fold) * ease(11, dt);
        g.legs += ((s < 0.35 ? 1 : 0) - g.legs) * ease(3, dt);
        g.pitch += (0.55 * (1 - s) + 0.1 - g.pitch) * ease(7, dt);
        beat(g, dt, 1.25 - 0.25 * s, 1.35 - 0.3 * s);
        if (s >= 1) {
          g.mode = MODE.FLY;
          g.burst = 2 + 2 * r();
          g.wait = span(GULL.aloft);
          // Round the flock nearest to it.
          let best = Infinity;
          h.flocks.forEach(({ at }, k) => {
            const d = Math.hypot(at[0] - g.x, at[1] - g.z);
            if (d < best) {
              best = d;
              g.flock = k;
            }
          });
        }
      } else if (g.mode === MODE.LAND) {
        const s = follow(g, dt);
        const flare = Math.max(0, (s - 0.62) / 0.38);
        g.fold += (0 - g.fold) * ease(6, dt);
        g.legs += ((s > 0.6 ? 1 : 0) - g.legs) * ease(4, dt);
        g.pitch += (0.02 + 0.6 * Math.sin(Math.min(flare * 1.25, 1) * 2.6) - g.pitch) * ease(6, dt);
        beat(g, dt, flare > 0 ? 0.75 : 0.12, 1.25);
        const p = perches[g.perch];
        if (s < 0.9 && fear.within(p.x, p.y, p.z, GULL.shy + 4)) {
          taken[g.perch] = false;
          g.perch = -1;
          down--;
          g.mode = MODE.FLY;
          g.burst = 3;
          g.wait = 6 + 8 * r();
        } else if (s >= 1) {
          stand(g, g.perch);
        }
      } else {
        fly(g, i, dt, now);
      }
    }
  };
  /** A noise of reach `d` at the fear's own place: the standing ones it reaches leave. */
  const stir = (x: number, y: number, z: number, d: number) => {
    for (const g of list) {
      if (
        g.mode === MODE.STAND &&
        g.alarm < 0 &&
        (g.x - x) ** 2 + (g.y - y) ** 2 + (g.z - z) ** 2 < d * d
      ) {
        g.alarm = 0.1 + 0.35 * r();
      }
    }
  };
  return { list, step, stir };
};
