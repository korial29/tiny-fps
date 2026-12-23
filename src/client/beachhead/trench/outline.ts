// The floors' outline (field.ts cut()) as runs from corner to corner, for the revetments to follow.
import type { P } from './field';

/** A run of the outline: its points, the floor on the side of `n(d)`; whether a real corner starts it. */
export type Run = P[];

const key = ([x, z]: P) => `${x.toFixed(4)} ${z.toFixed(4)}`;
const turn = (a: P, b: P, c: P) => {
  const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  return Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz);
};
const gap = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The lattice's crumbs at a corner (under this, m) are drawn together; a turn over CORNER (radians) is a corner. */
const [CRUMB, CORNER] = [0.16, 0.5];

/** The pieces chained into closed loops, their crumbs and the points on straight lines left out. */
const loops = (edges: [P, P][]): P[][] => {
  const from = new Map(edges.map(e => [key(e[0]), e]));
  const out: P[][] = [];
  while (from.size) {
    const [k0] = from.keys();
    const pts: P[] = [];
    for (let e = from.get(k0); e; e = from.get(key(e[1]))) {
      from.delete(key(e[0]));
      pts.push(e[0]);
    }
    let l = pts;
    for (const keep of [
      // First the crumbs, then what is on a line.
      (a: P, b: P) => gap(a, b) > CRUMB,
      (a: P, b: P, c: P) => Math.abs(turn(a, b, c)) > 0.03,
    ]) {
      const next: P[] = [];
      l.forEach((p, i) => {
        const a = next[next.length - 1] ?? l[l.length - 1];
        if (keep(a, p, l[(i + 1) % l.length])) {
          next.push(p);
        }
      });
      l = next;
    }
    if (l.length > 2) {
      out.push(l);
    }
  }
  return out;
};

/** The outline's runs, each from one corner to the next. */
export const runs = (edges: [P, P][]): Run[] =>
  loops(edges).flatMap(l => {
    const n = l.length;
    const corners = l
      .map((p, i) => (Math.abs(turn(l[(i + n - 1) % n], p, l[(i + 1) % n])) > CORNER ? i : -1))
      .filter(i => i >= 0);
    if (!corners.length) {
      return [[...l, l[0]]];
    }
    return corners.map((c, k) => {
      const to = corners[(k + 1) % corners.length];
      const m = (to - c + n) % n || n;
      return Array.from({ length: m + 1 }, (_, i) => l[(c + i) % n]);
    });
  });
