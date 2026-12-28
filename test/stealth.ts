// Test helper: whether a patient player gets through guards on their rounds (docs/INFILTRATION.md),
// worked out over the map's floor in steps of time. The guards walk their rounds on the bots' mesh and
// look about where they stop; the player goes crouched from square to square, and is wherever nobody has him
// before his eyes. All he could be at a tick is kept, so a place never reached is out of reach.
import { LOW_H } from '../src/shared/constants/movement';
import { PLAYER_R } from '../src/shared/constants/core';
import { navOf, path } from '../src/shared/nav';
import { clear, floorAt } from '../src/shared/physics/collision';
import { hidden, near } from '../src/shared/world';
import type { World } from '../src/shared/world';

type Vec3 = [number, number, number];

/**
 * What a guard sees by night, as infiltration/data.ts has it: a crouched player within `reach`, half the
 * `cone`; and how he walks his round: m/s, seconds at each point, how far he looks to either side there.
 */
export interface Eyes {
  reach: number;
  cone: number;
  walk: number;
  stop: number;
  sweep: number;
}
export const NIGHT: Eyes = { reach: 14, cone: 1, walk: 1.9, stop: 1.2, sweep: 0.6 };
/** Metres over the floor of a guard's eye, and of what he sees of a crouched man. */
const EYE = 1.6;
const LOW = 0.5;
/** Seconds a step: a square crossed crouched, at some 3 m/s. */
export const DT = 0.36;

/** The most a floor rises from one square to the next: a stair's, whose steps of 0.42 m are 0.55 m deep. */
const CLIMB = 0.85;

/** Where a guard is and looks at each step of his round, over one loop. */
export interface Beat {
  at: Vec3;
  yaw: number;
}

/** A round walked: its beats, one a DT, in a loop. */
export const beats = (
  w: World,
  { points, yaw }: { points: Vec3[]; yaw?: number },
  { walk, stop, sweep }: Eyes = NIGHT,
): Beat[] => {
  const out: Beat[] = [];
  const pause = (at: Vec3, facing: number, s: number) => {
    const n = Math.round(s / DT);
    for (let i = 0; i < n; i++) {
      out.push({ at, yaw: facing + sweep * Math.sin((2 * Math.PI * i) / n) });
    }
  };
  if (points.length === 1) {
    pause(points[0], yaw ?? 0, 4);
    return out;
  }
  const nav = navOf(w);
  points.forEach((from, k) => {
    const to = points[(k + 1) % points.length];
    let at = from;
    let facing = 0;
    // What is left of the step under way.
    let over = 0;
    for (const { to: next } of path(nav, w, from, to) ?? []) {
      const [dx, dy, dz] = [next[0] - at[0], next[1] - at[1], next[2] - at[2]];
      const l = Math.hypot(dx, dz);
      if (l < 1e-3) {
        continue;
      }
      facing = Math.atan2(-dx, -dz);
      let d = over;
      for (; d < l; d += walk * DT) {
        out.push({
          at: [at[0] + (dx * d) / l, at[1] + (dy * d) / l, at[2] + (dz * d) / l],
          yaw: facing,
        });
      }
      over = d - l;
      at = next;
    }
    pause(to, facing, stop);
  });
  return out;
};

/** A searchlight's pool by night, as the rules have it: m/s over its way, seconds still at each end. */
export const POOL = { speed: 3, stop: 1.5 };

/** The middle of a lamp's pool at each DT of its way there and back, over one loop. */
export const pools = (sweep: readonly Vec3[], { speed, stop } = POOL): Vec3[] => {
  const there: Vec3[] = [];
  let over = 0;
  sweep.slice(1).forEach((b, k) => {
    const a = sweep[k];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    let d = over;
    for (; d < l; d += speed * DT) {
      there.push([0, 1, 2].map(i => a[i] + ((b[i] - a[i]) * d) / l) as Vec3);
    }
    over = d - l;
  });
  const still = (p: Vec3) => Array.from({ length: Math.round(stop / DT) }, () => p);
  return [...still(sweep[0]), ...there, ...still(sweep.at(-1)!), ...[...there].reverse()];
};

/** Whether the lamp at `lamp`, its pool of radius `r` round `mid`, lights the crouched man at `at`. */
export const lights = (w: World, lamp: Vec3, mid: Vec3, r: number, at: Vec3): boolean =>
  Math.hypot(at[0] - mid[0], at[2] - mid[2]) <= r && !hidden(w, lamp, [at[0], at[1] + LOW, at[2]]);

/** A square of floor a crouched body fits on. */
export interface Square {
  at: Vec3;
  to: number[];
}

/** The floor's squares a metre a side over [x0, x1] by [z0, z1], each floor of them, joined where a body walks or drops 2 m. */
export const squares = (
  w: World,
  [x0, x1, z0, z1]: readonly [number, number, number, number],
): Square[] => {
  const all: Square[] = [];
  const by = new Map<string, number[]>();
  for (let x = x0 + 0.5; x < x1; x++) {
    for (let z = z0 + 0.5; z < z1; z++) {
      const tops = new Set(
        near(w, x, z, PLAYER_R)
          .map(i => w.def.brushes[i])
          .filter(b => !b.sheer)
          .map(b => b.max[1]),
      );
      const own: number[] = [];
      for (const y of tops) {
        if (Math.abs(floorAt(w, x, z, y + 0.05) - y) < 1e-6 && clear(w, x, z, y + 0.5, y + LOW_H)) {
          own.push(all.push({ at: [x, y, z], to: [] }) - 1);
        }
      }
      by.set(`${x},${z}`, own);
    }
  }
  for (const s of all) {
    const [x, y, z] = s.at;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const n of (i || j ? by.get(`${x + i},${z + j}`) : undefined) ?? []) {
          const up = all[n].at[1] - y;
          const hi = Math.max(y, all[n].at[1]);
          // Halfway, and across a corner both ways round it, a body passes.
          if (
            up <= CLIMB &&
            up >= -2.1 &&
            clear(w, x + i / 2, z + j / 2, hi + 0.5, hi + LOW_H) &&
            (!i ||
              !j ||
              [0.25, 0.75].every(k => clear(w, x + i * k, z + j * k, hi + 0.5, hi + LOW_H)))
          ) {
            s.to.push(n);
          }
        }
      }
    }
  }
  return all;
};

/** The square nearest to `v`. */
export const nearest = (all: Square[], v: readonly number[]): number =>
  all.reduce(
    (best, { at }, i) =>
      Math.hypot(at[0] - v[0], at[1] - v[1], at[2] - v[2]) <
      Math.hypot(...all[best].at.map((c, k) => c - v[k]))
        ? i
        : best,
    0,
  );

/** Whether a guard at `b` has the crouched player at `at` before his eyes. */
export const spots = (w: World, { at: g, yaw }: Beat, at: Vec3, { reach, cone }: Eyes = NIGHT) => {
  const [dx, dy, dz] = [at[0] - g[0], at[1] + LOW - g[1] - EYE, at[2] - g[2]];
  if (dx * dx + dy * dy + dz * dz > reach * reach) {
    return false;
  }
  const off = Math.atan2(-dx, -dz) - yaw;
  return (
    Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) <= cone &&
    !hidden(w, [g[0], g[1] + EYE, g[2]], [at[0], at[1] + LOW, at[2]])
  );
};

/**
 * The first step at which a player who starts at the square `from` can be at each of `goals` (a test on
 * the squares) with nobody ever having seen him, -1 where he never can within `max` steps.
 */
export const sneak = (
  w: World,
  all: Square[],
  rounds: Beat[][],
  from: number,
  goals: ((s: Square, i: number) => boolean)[],
  max: number,
  /** Whether a light has him at the tick. */
  lit: (t: number, at: Vec3) => boolean = () => false,
  /** The tick he sets off at. */
  t0 = 0,
): number[] => {
  const found = goals.map(() => -1);
  const targets = goals.map(g => new Set(all.flatMap((s, i) => (g(s, i) ? [i] : []))));
  let here = new Set([from]);
  for (let t = t0; t < t0 + max && here.size && found.includes(-1); t++) {
    const guards = rounds.map(r => r[t % r.length]);
    const next = new Set<number>();
    const tried = new Set<number>();
    const come = (i: number) => {
      if (!tried.has(i)) {
        tried.add(i);
        if (!lit(t, all[i].at) && !guards.some(g => spots(w, g, all[i].at))) {
          next.add(i);
        }
      }
    };
    for (const i of here) {
      come(i);
      all[i].to.forEach(come);
    }
    here = next;
    targets.forEach((g, k) => {
      if (found[k] < 0 && [...g].some(i => here.has(i))) {
        found[k] = t;
      }
    });
  }
  return found;
};

/** Metres from a square to the nearest thing on its floor that hides a crouched man, wide enough for one. */
export const cover = (w: World, { at: [x, y, z] }: Square, far = 12): number =>
  near(w, x, z, far).reduce((least, i) => {
    const { min, max } = w.def.brushes[i];
    const [dx, dz] = [Math.max(min[0] - x, 0, x - max[0]), Math.max(min[2] - z, 0, z - max[2])];
    return max[1] >= y + LOW_H &&
      min[1] < y + 0.3 &&
      Math.max(max[0] - min[0], max[2] - min[2]) > 0.8
      ? Math.min(least, Math.hypot(dx, dz))
      : least;
  }, Infinity);
