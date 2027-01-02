// A large triangle laid on the relief's lattice, which creases under it every 4 m: whole where it
// fits, else with no more points than keep it over the lattice and close to it (rims.ts).
import { ground } from '../../shared/relief';
import type { World } from '../../shared/world';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { CLEAR, PROUD } from './data';

/** The lattice's creases in its own measure (cells): the squares' sides, then their diagonals, each where one of these is whole. */
const CREASES: ((p: number[]) => number)[] = [p => p[0], p => p[1], p => p[0] - p[1]];

/** A polygon (points [u, v, weights...]) cut in two along the line d = `line`. */
const cut = (poly: number[][], d: (p: number[]) => number, line: number) => {
  const [low, high]: number[][][] = [[], []];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const [e, f] = [d(p) - line, d(q) - line];
    if (e <= 0) {
      low.push(p);
    }
    if (e >= 0) {
      high.push(p);
    }
    if (e * f < 0) {
      const on = p.map((v, n) => v + ((q[n] - v) * e) / (e - f));
      low.push(on);
      high.push(on);
    }
  });
  return [low, high];
};

/** A polygon cut along every crease under it. */
const creased = (poly: number[][]) => {
  let pieces = [poly];
  for (const d of CREASES) {
    const at = poly.map(d);
    for (let l = Math.ceil(Math.min(...at) + 1e-3); l < Math.max(...at) - 1e-3; l++) {
      pieces = pieces.flatMap(piece => {
        const e = piece.map(p => d(p) - l);
        return Math.min(...e) > -1e-3 || Math.max(...e) < 1e-3 ? [piece] : cut(piece, d, l);
      });
    }
  }
  return pieces;
};

/** A point over the ground: its weights in the triangle, the ground under it and the height it would be laid at. */
type Spot = { w: number[]; h: number; y: number };

/** The height of the flat triangle a, b, c at weights `w`, or undefined outside it. */
const over = (a: Spot, b: Spot, c: Spot, w: number[]) => {
  const area = (p: number[], q: number[], r: number[]) =>
    (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const all = area(a.w, b.w, c.w);
  if (Math.abs(all) < 1e-9) {
    return undefined;
  }
  const [i, j] = [area(w, b.w, c.w) / all, area(a.w, w, c.w) / all];
  const k = 1 - i - j;
  return Math.min(i, j, k) < -1e-6 ? undefined : i * a.y + j * b.y + k * c.y;
};

const TENTHS = Array.from({ length: 11 }, (_, i) => (i + 1) / 12);

const clears = (y: number, { h }: Spot) => y > h + CLEAR && y < h + PROUD;

/** The fewest points of a side (its ends first and last) whose straight lines fit over the others: the furthest next one each time. */
const side = (l: Spot[], along: (s: Spot) => number) => {
  const kept = [l[0]];
  let i = 0;
  while (i < l.length - 1) {
    let j = l.length - 1;
    for (; j > i + 1; j--) {
      const [a, b] = [l[i], l[j]];
      const at = (s: Spot) => a.y + ((b.y - a.y) * (along(s) - along(a))) / (along(b) - along(a));
      if (l.slice(i + 1, j).every(s => clears(at(s), s))) {
        break;
      }
    }
    kept.push(l[j]);
    i = j;
  }
  return kept;
};

/**
 * Lays the triangle `t` (vertices in the renderer's format, each a little proud of the ground) on the
 * lattice, between CLEAR and PROUD over it. Each side first, on its own, so the triangle across it
 * takes the same points and no step shows between them (pixel mode inks one); then the inside: a fan
 * from one of the side's points or from one within, else a cut along every crease. Raised clear of
 * the creases instead, whole, the band stood up to 1.3 m over the Bowl's crest.
 */
export const drape = (t: number[][], land: World): number[][] => {
  const { x0, z0, cell } = land.relief!;
  const up = t.map(p => p[1] - ground(land, p[0], p[2]));
  const spot = ([u, v, ...w]: number[]): Spot => {
    const h = ground(land, x0 + u * cell, z0 + v * cell);
    return { w, h, y: h + w[0] * up[0] + w[1] * up[1] + w[2] * up[2] };
  };
  const pieces = creased(
    t.map((p, i) => [(p[0] - x0) / cell, (p[2] - z0) / cell, +(i === 0), +(i === 1), +(i === 2)]),
  ).map(l => l.map(spot));
  const spots = pieces.flat();
  const inside = spots.filter(s => Math.min(...s.w) > 1e-6);
  // The sides, corner k to the next.
  const sides = [0, 1, 2].map(k => {
    const n = (k + 1) % 3;
    const off = (k + 2) % 3;
    // Both triangles on a side walk it the same way, by its ends' places.
    const back = t[k][0] - t[n][0] || t[k][2] - t[n][2];
    const along = (s: Spot) => (back > 0 ? s.w[k] : s.w[n]);
    const l = spots
      .filter(s => s.w[off] < 1e-6)
      .sort((a, b) => along(a) - along(b))
      .filter((s, i, all) => !i || along(s) - along(all[i - 1]) > 1e-4);
    const kept = side(l, along);
    return back > 0 ? kept.reverse() : kept;
  });
  const rim = sides.flatMap(l => l.slice(0, -1));
  /** The fan from `m` to the rim; none when a side's point would lie along one of its lines, and be lost. */
  const fan = (m: Spot) => {
    const fans = rim
      .map((a, i) => [m, a, rim[(i + 1) % rim.length]])
      .filter(f => f[1] !== m && f[2] !== m);
    return fans.every(
      ([p, q, r]) =>
        (q.w[0] - p.w[0]) * (r.w[1] - p.w[1]) - (q.w[1] - p.w[1]) * (r.w[0] - p.w[0]) > 1e-7,
    )
      ? fans
      : undefined;
  };
  const bare = (w: number[]) =>
    ground(
      land,
      w[0] * t[0][0] + w[1] * t[1][0] + w[2] * t[2][0],
      w[0] * t[0][2] + w[1] * t[1][2] + w[2] * t[2][2],
    );
  /** Whether a line within the triangle clears the creases it crosses. */
  const spoke = (a: Spot, b: Spot) =>
    TENTHS.every(f => {
      const w = a.w.map((v, i) => v + (b.w[i] - v) * f);
      return clears(a.y + (b.y - a.y) * f, { w, h: bare(w), y: 0 });
    });
  const fits = (fans: Spot[][]) =>
    fans.every(([m, a]) => Math.min(...m.w.map((v, i) => v + a.w[i])) < 1e-6 || spoke(m, a)) &&
    inside.every(s => {
      for (const [a, b, c] of fans) {
        const y = over(a, b, c, s.w);
        if (y !== undefined) {
          return clears(y, s);
        }
      }
      return false;
    });
  let laid: Spot[][] | undefined;
  for (const m of [...rim, ...inside]) {
    const fans = fan(m);
    if (fans && (!laid || fans.length < laid.length) && fits(fans)) {
      laid = fans;
    }
  }
  if (!laid) {
    // Every crease, what is on a side kept to the side's own lines.
    const flat = (s: Spot): Spot => {
      const k = [0, 1, 2].find(i => s.w[(i + 2) % 3] < 1e-6);
      if (k === undefined) {
        return s;
      }
      const l = sides[k];
      const n = (k + 1) % 3;
      const i = Math.max(
        l.findIndex((q, j) => j > 0 && q.w[n] >= s.w[n] - 1e-9),
        1,
      );
      const [a, b] = [l[i - 1], l[i]];
      return { ...s, y: a.y + ((b.y - a.y) * (s.w[n] - a.w[n])) / (b.w[n] - a.w[n]) };
    };
    laid = pieces.flatMap(l => {
      const q = l.map(flat);
      return q.slice(2).map((_, i) => [q[0], q[i + 1], q[i + 2]]);
    });
  }
  return laid.flat().map(({ w, y }) => {
    const q = t[0].map((_, n) => w[0] * t[0][n] + w[1] * t[1][n] + w[2] * t[2][n]);
    return [q[0], y, q[2], ...unit(q.slice(3, 6) as Vec3), q[0], q[2], t[0][8], q[9]];
  });
};
