// What is seen is what is run on, up a wall (docs/SERAPH.md, "Pieces"): the walls a runner goes
// along and kicks off (the Quill's, the Pinion, the crest) are drawn past their boxes, their vane
// arched over the top and a blade past each end (plate.ts). Fills (shared/seraph/fill.ts) stand
// under that outline at any height: nothing drawn there stands far from a box, and no fill stands
// far from the drawing. The user, 2026-12-11: a wall-kick up the Quill went into the drawn vane
// over its box's top and fell.
import { describe, expect, it } from 'vitest';
import { LAYOUT, SERAPH } from '../../shared/seraph/level';
import type { Piece } from '../../shared/seraph/constants';
import type { Brush } from '../../shared/world';
import { STRIDE } from '../mesh';
import { sculpt } from './fit';

/** The farthest a drawn point of a wall's outline stands from every box, and a fill's face from the outline (metres). */
const MOST = 0.5;
/** Fill faces are sampled this far apart. */
const GRID = 0.25;

/** The walls run along: a feather on edge (the Quill's two, the Pinion) and the crest, both halves. */
const WALLS = LAYOUT.filter(
  p => (p.kind == 'feather' || p.kind == 'halo' || p.kind == 'rib') && p.max[1] - p.min[1] > 2,
);
const BRUSHES: Brush[] = SERAPH.brushes;
const same = (a: { min: number[]; max: number[] }, b: { min: number[]; max: number[] }) =>
  [0, 1, 2].every(
    i => Math.abs(a.min[i] - b.min[i]) < 1e-6 && Math.abs(a.max[i] - b.max[i]) < 1e-6,
  );
/** The fills: brushes no piece of LAYOUT is drawn over. */
const FILLS = BRUSHES.filter(b => !LAYOUT.some(p => same(p, b)));

const past = (c: number[], b: { min: number[]; max: number[] }) =>
  Math.hypot(...[0, 1, 2].map(i => Math.max(b.min[i] - c[i], 0, c[i] - b.max[i])));

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The distance from `p` to the triangle a, b, c (Ericson, Real-Time Collision Detection 5.1.5). */
const toTriangle = (p: V, a: V, b: V, c: V): number => {
  const [ab, ac, ap] = [sub(b, a), sub(c, a), sub(p, a)];
  const at = (u: number, v: number) =>
    Math.hypot(...[0, 1, 2].map(i => a[i] + u * ab[i] + v * ac[i] - p[i]));
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  if (d1 <= 0 && d2 <= 0) {
    return at(0, 0);
  }
  const bp = sub(p, b);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) {
    return at(1, 0);
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    return at(d1 / (d1 - d3), 0);
  }
  const cp = sub(p, c);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) {
    return at(0, 1);
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    return at(0, d2 / (d2 - d6));
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return at(1 - w, w);
  }
  const k = 1 / (va + vb + vc);
  return at(vb * k, vc * k);
};

/** Where the line through `p` along the axis `a` crosses the triangle `t`: the coordinate along `a`, or undefined. */
const cross = (t: V[], p: V, a: number): number | undefined => {
  const [u, w] = [(a + 1) % 3, (a + 2) % 3];
  const [x0, y0, x1, y1, x2, y2] = [t[0][u], t[0][w], t[1][u], t[1][w], t[2][u], t[2][w]];
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (Math.abs(d) < 1e-12) {
    return undefined;
  }
  const l0 = ((y1 - y2) * (p[u] - x2) + (x2 - x1) * (p[w] - y2)) / d;
  const l1 = ((y2 - y0) * (p[u] - x2) + (x0 - x2) * (p[w] - y2)) / d;
  const l2 = 1 - l0 - l1;
  return l0 < -1e-9 || l1 < -1e-9 || l2 < -1e-9
    ? undefined
    : l0 * t[0][a] + l1 * t[1][a] + l2 * t[2][a];
};

/** Whether `q` is within the drawn plate: its surface on either side of it across `t`, within `reach`. */
const within = (tris: V[][], q: V, t: number, reach: number): boolean => {
  let [below, above] = [false, false];
  for (const r of tris) {
    const x = cross(r, q, t);
    if (x !== undefined && Math.abs(x - q[t]) <= reach) {
      below ||= x <= q[t];
      above ||= x >= q[t];
    }
  }
  return below && above;
};

/** A wall's own mesh, as triangles of three corners. */
const triangles = (p: Piece): V[][] => {
  const v: number[] = [];
  sculpt(v, p);
  const out: V[][] = [];
  for (let i = 0; i + 3 * STRIDE <= v.length; i += 3 * STRIDE) {
    out.push([0, 1, 2].map(k => [0, 1, 2].map(j => v[i + k * STRIDE + j]) as V));
  }
  return out;
};

const name = (p: Piece) => `${p.kind} ${p.min}..${p.max}`;
const at = (c: number[]) => c.map(x => x.toFixed(1)).join(', ');

describe("Seraphfall's walls run along", () => {
  it('are the Quill, the Pinion, the ribs and the crest, both halves', () => {
    expect(WALLS.length).toBe(11);
  });

  for (const p of WALLS) {
    const tris = triangles(p);
    it(`${name(p)}: nothing drawn over its top or past its ends stands far from a box`, () => {
      const far = new Map<string, string>();
      for (const t of tris) {
        const c = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3);
        // Within the box's span and under its top, fit.test.ts holds the flanks; under its foot is its underside.
        const within = [0, 2].every(i => c[i] >= p.min[i] && c[i] <= p.max[i]);
        if ((within && c[1] <= p.max[1]) || c[1] < p.min[1]) {
          continue;
        }
        const d = Math.min(...BRUSHES.map(b => past(c, b)));
        if (d > MOST) {
          far.set(c.map(x => Math.round(x)).join(','), `${at(c)}: ${d.toFixed(2)} m`);
        }
      }
      expect([...far.values()].join('\n')).toBe('');
    });

    it(`${name(p)}: no fill round it stands far from its drawing`, () => {
      // Its fills: across its thickness, over its top, past its ends.
      const t = p.max[0] - p.min[0] < p.max[2] - p.min[2] ? 0 : 2;
      const near = FILLS.filter(
        b =>
          b.max[t] > p.min[t] &&
          b.min[t] < p.max[t] &&
          b.max[2 - t] > p.min[2 - t] - 4 &&
          b.min[2 - t] < p.max[2 - t] + 4 &&
          b.max[1] > p.min[1] &&
          b.min[1] < p.max[1] + 6,
      );
      const bad = new Map<string, string>();
      for (const b of near) {
        for (let a = 0; a < 3; a++) {
          for (const s of [b.min[a], b.max[a]]) {
            const [u, w] = [(a + 1) % 3, (a + 2) % 3];
            const n = (k: number) => Math.max(1, Math.ceil((b.max[k] - b.min[k]) / GRID));
            for (let i = 0; i <= n(u); i++) {
              for (let j = 0; j <= n(w); j++) {
                const q = [0, 0, 0] as V;
                q[a] = s;
                q[u] = b.min[u] + ((b.max[u] - b.min[u]) * i) / n(u);
                q[w] = b.min[w] + ((b.max[w] - b.min[w]) * j) / n(w);
                // A face inside the wall's box or another brush is no surface anybody touches.
                const hidden = BRUSHES.some(
                  o => o !== b && q.every((x, k) => x > o.min[k] + 0.01 && x < o.max[k] - 0.01),
                );
                // Inside the drawn plate, between its two flanks, it is behind the drawing.
                if (hidden || past(q, p) > 6 || within(tris, q, t, p.max[t] - p.min[t])) {
                  continue;
                }
                let d = Infinity;
                for (const t of tris) {
                  if (
                    [0, 1, 2].every(k => Math.min(t[0][k], t[1][k], t[2][k]) - d < q[k]) &&
                    [0, 1, 2].every(k => Math.max(t[0][k], t[1][k], t[2][k]) + d > q[k])
                  ) {
                    d = Math.min(d, toTriangle(q, t[0], t[1], t[2]));
                  }
                }
                if (d > MOST) {
                  bad.set(at(b.min) + '..' + at(b.max), `face at ${at(q)}: ${d.toFixed(2)} m`);
                }
              }
            }
          }
        }
      }
      expect([...bad].map(([k, s]) => `${k} ${s}`).join('\n')).toBe('');
    });
  }
});
