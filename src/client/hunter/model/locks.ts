// The dreadlocks of the Hunter's bare head: the helmet's (DREADS), rooted in the skull under the
// others, and the rows on the top of the head (TOP_LOCKS; the user, 2026-12-23) combed back over it.
import { STRIDE, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { LEAVE, LOCK, SEAT, TOP_LOCKS, UNDER } from '../data/face';
import { DREADS } from './constants';
import { seated, skullAt, topAt } from './face';
import { bezier, knotsOf, lock } from './head';
import { part } from './surface';
import type { Model } from './types';

/** The points of over()'s path that lie on the scalp, and how much of a lock rooted under the others is held by them. */
const LYING = 7;
const UNDER_FREE = 0.06;

/** Smooths the corners of `path`, its ends kept. */
const eased = (path: Vec3[]): Vec3[] =>
  path.map((p, i) =>
    i && i < path.length - 1
      ? (p.map((v, k) => (path[i - 1][k] + 2 * v + path[i + 1][k]) / 4) as Vec3)
      : p,
  );
/** The way along `path` by its length, 0 to 1, and that length. */
const measured = (path: Vec3[]): [(t: number) => Vec3, number] => {
  const far = [0];
  for (let i = 1; i < path.length; i++) {
    far.push(far[i - 1] + Math.hypot(...path[i].map((v, k) => v - path[i - 1][k])));
  }
  const length = far[far.length - 1];
  return [
    t => {
      const d = t * length;
      let i = 1;
      while (i < path.length - 1 && far[i] < d) {
        i++;
      }
      const u = (d - far[i - 1]) / (far[i] - far[i - 1]);
      return path[i].map((v, k) => path[i - 1][k] + (v - path[i - 1][k]) * u) as Vec3;
    },
    length,
  ];
};

/** The lock `j` of TOP_LOCKS on his side `s`: over the skull, then down. */
const over = (s: number, j: number): Vec3[] => {
  const [from, rim, leave, length, out] = TOP_LOCKS[j];
  const root = skullAt(1.935, from);
  const [x0, z0] = [root[0] * rim, root[2] * rim];
  const [x1, , z1] = skullAt(LEAVE, leave);
  const path = [0, 0.17, 0.34, 0.5, 0.66, 0.82, 0.95].map((t): Vec3 => {
    const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
    const p = seated([x, topAt(x, z), z]);
    // It lies on the scalp, its root in it; the second row over the first.
    const n = unit([p[0], p[1] - 1.74 - SEAT.lift, p[2] - 0.02]);
    const lift = t ? LOCK.lie[+(rim < 0.8)] : -0.006;
    return [s * (p[0] + n[0] * lift), p[1] + n[1] * lift, p[2] + n[2] * lift];
  });
  const [ex, ey, ez] = seated([x1, LEAVE, z1]);
  const [dx, dz] = [s * Math.sin(leave), -Math.cos(leave)];
  // The left ones stay inside the shoulder cannon's post.
  const far = s < 0 && leave < 2.25 ? Math.min(out, 0.07) : out;
  const fall = bezier([
    [s * ex + 0.02 * dx, ey, ez + 0.02 * dz],
    [s * ex + 0.6 * far * dx, ey - 0.03, ez + 0.6 * far * dz],
    [s * ex + 0.95 * far * dx, ey - 0.4 * length, ez + 0.95 * far * dz],
    [s * ex + far * dx, ey - length, ez + far * dz + (j % 2 ? 0.012 : -0.01)],
  ]);
  return eased(eased([...path, ...[0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map(fall)]));
};

/** One lock of the model (hair.ts hangs it): the floats of its part that are its own, its middle line and where it leaves the scalp. */
export interface Strand {
  part: string;
  from: number;
  to: number;
  at: (t: number) => Vec3;
  /** 0 to 1 along it: none of it moves on the head up to there. */
  free: number;
  /** Whether it falls over the chest. */
  chest: boolean;
}

/** Thickens what of `out` comes from the float `from` on, along its normals: a lock's own round. */
const fatten = (out: number[], from: number) => {
  for (let i = from; i < out.length; i += STRIDE) {
    for (let c = 0; c < 3; c++) {
      out[i + c] += LOCK.fat * out[i + 3 + c];
    }
  }
};

/** All his locks at the level `lod` into `m`, a part a side as the helmet's; each of them. */
export function locks(m: Model): Strand[] {
  const strands: Strand[] = [];
  const sides = m.lod ? 8 : 4;
  for (const s of [-1, 1]) {
    part(m, 'Dreads' + s);
    DREADS.forEach(([degrees, length, , bands, chest], j) => {
      const knots = knotsOf(s, j);
      // From the skull's own side, the rest drawn in after it, less and less.
      const [x, y, z] = seated(skullAt(UNDER, Math.PI / 2 + (degrees * Math.PI) / 180));
      const by = [s * x - knots[0][0], y - knots[0][1], z - knots[0][2]];
      const drawn = [1, 0.8, 0.5, 0.3].map((k, i) =>
        knots[i].map((v, c) => v + by[c] * (c === 1 && i ? 0.6 : k)),
      ) as Vec3[];
      if (chest) {
        // Down close by the cheek, clear of the mouth, back beside the jaw.
        drawn[1][0] -= s * 0.028;
        drawn[2][0] -= s * 0.02;
        drawn[1][1] -= 0.025;
        drawn[1][2] += 0.02;
        drawn[2][2] += 0.1;
      }
      // The mane's body round the jaw; the left ones clear of the shoulder cannon's post.
      const turn = (degrees * Math.PI) / 180;
      LOCK.swell.forEach((k, i) => {
        const out = s < 0 && i && !chest ? k / 2 : k;
        drawn[i + 1][0] += s * out * Math.cos(turn);
        drawn[i + 1][2] += out * Math.sin(turn);
      });
      const from = m.out.length;
      const at = bezier(drawn);
      lock(m, at, length, bands, j, m.lod ? 7 : 4, sides);
      fatten(m.out, from);
      strands.push({
        ...{ part: 'Dreads' + s, from, to: m.out.length, at },
        ...{ free: UNDER_FREE, chest: !!chest },
      });
    });
    TOP_LOCKS.forEach(([, , , , , bands], j) => {
      const path = over(s, j);
      const [at, length] = measured(path);
      const from = m.out.length;
      lock(m, at, length, bands, j + 1, m.lod ? 15 : 6, sides);
      fatten(m.out, from);
      // On the scalp as far as it lies there: the points of over() before its fall.
      const lying = measured(path.slice(0, LYING))[1];
      strands.push({
        ...{ part: 'Dreads' + s, from, to: m.out.length, at },
        ...{ free: lying / length, chest: false },
      });
    });
  }
  return strands;
}
