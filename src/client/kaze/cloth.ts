// Kazehime's cloth and hair: surfaces given by a function of (u across, v along), woven into triangles over
// a grid, whole on a joint or cut along a chain into the pieces its joints bend.
import { cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { curve } from '../dread/forge';
import { against, vertex } from '../shape/emit';
import { along } from '../shape/vec';
import type { Chain } from './data/joints';

export type Surface = (u: number, v: number) => Vec3;
/** A colour from the place on the surface and in the world. */
export type Dye = (u: number, v: number, p: Vec3) => readonly number[];

export interface Cloth {
  f: Surface;
  /** The grid's columns and rows. */
  us: readonly number[];
  vs: readonly number[];
  /** Which way its right side looks at `p`, roughly. */
  away: (p: Vec3) => Vec3;
  dye: Dye;
  layer: number | ((u: number, v: number) => number);
  /** Its other side, drawn when it is given: `thick` metres under the first, sewn to it at the edges; from the row `from` on, where it is seen. */
  back?: { dye: Dye; thick: number; layer?: number; from?: number };
  /** Where it ends at each `u`, short of the last row: a torn edge. */
  hem?: (u: number) => number;
  /** Closed on itself round u. */
  closed?: boolean;
}

/** `n` + 1 numbers from `a` to `b`. */
export const steps = (a: number, b: number, n: number): number[] =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

const E = 1e-3;

/** The rows of `c` from `v0` to `v1` into the list `to` gives for them: one list, or one a piece of a chain. */
export const weave = (c: Cloth, to: (v: number) => number[]): void => {
  const { f, us, vs, dye, back, hem, closed } = c;
  const [U, V] = [us.length, vs.length];
  const ends = us.map(u => (hem ? hem(u) : Infinity));
  const at: Vec3[] = [];
  const n: Vec3[] = [];
  let sign = 0;
  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const [u, v] = [us[i], Math.min(vs[j], ends[i])];
      const p = f(u, v);
      const x = cross(sub(f(u + E, v), p), sub(f(u, v + E), p));
      // At a point (a strand's tip) it has no slope across: it looks away.
      const w =
        dot(x, x) > 1e-22
          ? unit(x)
          : unit(c.away(p).map((k, i) => (k + (i === 1 ? 1e-6 : 0)) * (sign < 0 ? -1 : 1)) as Vec3);
      at.push(p);
      n.push(w);
      // A few places tell which way it was drawn.
      if ((i * V + j) % 7 === 3) {
        sign += dot(w, c.away(p));
      }
    }
  }
  const way = sign < 0 ? -1 : 1;
  n.forEach(w => ((w[0] *= way), (w[1] *= way), (w[2] *= way)));
  // The two sides meet along the edges.
  const under = back
    ? at.map((p, k) => {
        const [i, j] = [Math.floor(k / V), k % V];
        const rim = (!closed && (i === 0 || i === U - 1)) || (!!hem && vs[j] >= ends[i]);
        return rim || j === V - 1 ? p : along(p, n[k], -back.thick);
      })
    : at;
  // Each corner is dyed once, however many triangles meet there.
  const dyed = (d: Dye, P: Vec3[]) => {
    const had: number[][] = [];
    return (k: number) =>
      (had[k] ??= d(
        us[Math.floor(k / V)],
        Math.min(vs[k % V], ends[Math.floor(k / V)]),
        P[k],
      ) as number[]);
  };
  const [front, behind] = [dyed(dye, at), back && dyed(back.dye, under)];
  const layerAt = (k: number) =>
    typeof c.layer === 'number'
      ? c.layer
      : c.layer(us[Math.floor(k / V)], Math.min(vs[k % V], ends[Math.floor(k / V)]));
  for (let j = 0; j + 1 < V; j++) {
    const out = to((vs[j] + vs[j + 1]) / 2);
    for (let i = 0; i + 1 < U; i++) {
      if (hem && vs[j] >= ends[i] && vs[j] >= ends[i + 1]) {
        continue;
      }
      const q = [i * V + j, i * V + j + 1, (i + 1) * V + j + 1, (i + 1) * V + j];
      for (const t of [
        [q[0], q[1], q[2]],
        [q[0], q[2], q[3]],
      ]) {
        const face = (P: Vec3[], s: number, d: (k: number) => number[], layer?: number) => {
          const [a, b, e] = t.map(k => P[k]);
          const x = cross(sub(b, a), sub(e, a));
          if (dot(x, x) < 1e-14) {
            return;
          }
          const m = n[t[0]].map((_, k) => s * (n[t[0]][k] + n[t[1]][k] + n[t[2]][k])) as Vec3;
          for (const k of against(a, b, e, m) ? [t[0], t[2], t[1]] : t) {
            const [x1, y1, z1] = n[k];
            vertex(out, P[k], [x1 * s, y1 * s, z1 * s], d(k), layer ?? layerAt(k));
          }
        };
        face(at, 1, front);
        if (back && behind && vs[j] >= (back.from ?? -Infinity)) {
          face(under, -1, behind, back.layer);
        }
      }
    }
  }
};

/** Where a chain runs at `v`, counted in its joints: a smooth line through them, straight on before the first. */
export const lineOf =
  ({ pts }: Pick<Chain, 'pts'>) =>
  (v: number): Vec3 =>
    v < 0 ? along(pts[0], sub(pts[1], pts[0]), v) : curve(pts, Math.min(v, pts.length - 1));

/** The frame of a chain at `v`: its place, its way, `side` kept across it and the way out of both. */
export const frameOf = (line: (v: number) => Vec3, side: Vec3) => (v: number) => {
  const p = line(v);
  const t = unit(sub(line(v + 0.02), line(v - 0.02)));
  const s = unit(sub(side, t.map(x => x * dot(side, t)) as Vec3));
  return { p, t, s, f: cross(s, t) };
};

/** A strip of light or paint on a surface `lay` (a, b, off it), along `path` of [a, b, half its width]. */
export const stroke = (
  out: number[],
  lay: (a: number, b: number) => Vec3,
  path: readonly (readonly [number, number, number])[],
  rgb: readonly number[],
  layer: number,
  toward: Vec3,
): void => {
  const n = path.length;
  const side = path.map(([a, b, w], i) => {
    const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(n - 1, i + 1)]];
    const [x, y] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(x, y) || 1;
    return [lay(a - (y / l) * w, b + (x / l) * w), lay(a + (y / l) * w, b - (x / l) * w)];
  });
  for (let i = 0; i + 1 < n; i++) {
    const [[a, b], [d, c]] = [side[i], side[i + 1]];
    for (const t of [
      [a, b, c],
      [a, c, d],
    ]) {
      const x = cross(sub(t[1], t[0]), sub(t[2], t[0]));
      if (dot(x, x) < 1e-16) {
        continue;
      }
      const w = unit(dot(x, toward) < 0 ? (x.map(k => -k) as Vec3) : x);
      for (const p of dot(x, toward) < 0 ? [t[0], t[2], t[1]] : t) {
        vertex(out, p, w, rgb as number[], layer);
      }
    }
  }
};
