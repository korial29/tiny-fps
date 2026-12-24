import { expect, test } from 'vitest';
import { SKIN, type Piece } from '../../shared/seraph/constants';
import { LAYOUT } from '../../shared/seraph/level';
import { STRIDE } from '../mesh';
import { sculpt, touched } from './fit';
import { sculpture } from './index';
import { generated } from '../../shared/gen';

/** How far in from a face's edges it is sampled: past the round of the edge. */
const INSET = 0.4;
/** How far in front of a touched face nothing is drawn but its own skin: what a hand or a foot would go through. */
const CLEAR = 0.5;
/** The same over a top that is walked: nothing drawn stands on a floor, but another box's own skin. */
const HEAD = 2;

type Tri = number[];
const triangles = (v: number[]): Tri[] => {
  const out: Tri[] = [];
  for (let i = 0; i + 3 * STRIDE <= v.length; i += 3 * STRIDE) {
    out.push(
      [0, 1, 2].flatMap(k => [v[i + k * STRIDE], v[i + k * STRIDE + 1], v[i + k * STRIDE + 2]]),
    );
  }
  return out;
};

/** Where the line through `p` along the axis `a` crosses the triangle `t`: the coordinate along `a`, or undefined. */
const cross = (t: Tri, p: number[], a: number): number | undefined => {
  const [u, w] = [(a + 1) % 3, (a + 2) % 3];
  const [x0, y0, x1, y1, x2, y2] = [t[u], t[w], t[3 + u], t[3 + w], t[6 + u], t[6 + w]];
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (Math.abs(d) < 1e-12) {
    return undefined;
  }
  const l0 = ((y1 - y2) * (p[u] - x2) + (x2 - x1) * (p[w] - y2)) / d;
  const l1 = ((y2 - y0) * (p[u] - x2) + (x0 - x2) * (p[w] - y2)) / d;
  const l2 = 1 - l0 - l1;
  return l0 < -1e-9 || l1 < -1e-9 || l2 < -1e-9
    ? undefined
    : l0 * t[a] + l1 * t[3 + a] + l2 * t[6 + a];
};

const inside = (b: Piece, p: number[], pad: number) =>
  p.every((v, i) => v > b.min[i] - pad && v < b.max[i] + pad);

/** The points a face of `p` is sampled at: a grid over it, or a row along a ledge. */
const samples = (p: Piece, a: number, s: number, band?: number): number[][] => {
  const [u, w] = [(a + 1) % 3, (a + 2) % 3];
  const span = (k: number) => {
    if (band && k == 1) {
      return [p.max[1] - band / 2];
    }
    const [lo, hi] = [p.min[k] + INSET, p.max[k] - INSET];
    const n = Math.max(2, Math.min(9, Math.ceil((hi - lo) / 1.5)));
    return Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
  };
  const out: number[][] = [];
  for (const x of span(u)) {
    for (const y of span(w)) {
      const q = [0, 0, 0];
      [q[a], q[u], q[w]] = [s > 0 ? p.max[a] : p.min[a], x, y];
      out.push(q);
    }
  }
  return out;
};

/** How the faces of `pieces` fare against the triangles `tris`: what is not covered within SKIN, and what stands in front. */
const check = (pieces: Piece[], tris: Tri[], boxes: Piece[] = LAYOUT) => {
  const bare: string[] = [];
  const hidden: string[] = [];
  let seen = 0;
  for (const p of pieces) {
    for (const { a, s, band } of touched(p)) {
      const at = s > 0 ? p.max[a] : p.min[a];
      const [u, w] = [(a + 1) % 3, (a + 2) % 3];
      const near = tris.filter(t => {
        const lo = (k: number) => Math.min(t[k], t[3 + k], t[6 + k]);
        const hi = (k: number) => Math.max(t[k], t[3 + k], t[6 + k]);
        return (
          hi(a) > at - CLEAR &&
          lo(a) < at + HEAD &&
          hi(u) > p.min[u] &&
          lo(u) < p.max[u] &&
          hi(w) > p.min[w] &&
          lo(w) < p.max[w]
        );
      });
      for (const q of samples(p, a, s, band)) {
        const out = [...q];
        out[a] += s * 0.05;
        // A face another box stands against is nobody's to touch there.
        if (boxes.some(b => b !== p && inside(b, out, 0.02))) {
          continue;
        }
        seen++;
        const hits = near.map(t => cross(t, q, a)).filter(h => h !== undefined);
        const off = hits.map(h => (h - at) * s);
        const name = `${p.kind} ${p.min} face ${a}${s > 0 ? '+' : '-'} at ${q.map(v => v.toFixed(2))}`;
        if (!off.some(d => Math.abs(d) <= SKIN)) {
          bare.push(`${name}: nearest ${Math.min(...off.map(Math.abs)).toFixed(2)}`);
        }
        const reach = a == 1 && s > 0 ? HEAD : CLEAR;
        const front = off.filter(d => {
          const hit = [...q];
          hit[a] = at + s * d;
          return d > SKIN && d <= reach && !boxes.some(b => b !== p && inside(b, hit, 0.5));
        });
        if (front.length) {
          hidden.push(`${name}: ${front.map(d => d.toFixed(2))} in front`);
        }
      }
    }
  }
  return { bare, hidden, seen };
};

test('each family draws within SKIN of every face of its box a runner touches', () => {
  // A limb is one bone over its boxes: the next test has it.
  for (const p of LAYOUT.filter(b => b.kind != 'limb')) {
    const o: number[] = [];
    sculpt(o, p);
    const { bare, seen } = check([p], triangles(o));
    expect(bare, p.kind).toEqual([]);
    expect(seen > 0, `${p.kind} ${p.min}`).toBe(touched(p).length > 0);
  }
});

test('nothing of the whole sculpture stands in front of a touched face', () => {
  const g = sculpture();
  let n = g.next();
  while (!n.done) {
    n = g.next();
  }
  const { bare, hidden, seen } = check(LAYOUT, triangles(n.value.land.concat(n.value.veil)));
  expect(bare).toEqual([]);
  expect(hidden).toEqual([]);
  expect(seen).toBeGreaterThan(2000);
});

test("a generated nave's blocks of basalt are drawn whole, within SKIN of their boxes", () => {
  // Drawn as a stair's step with no way down, their top and front were no numbers (2026-12-24).
  for (const seed of [2027808452, 387276917]) {
    const blocks = generated('seraphfall', seed)!.remains!.pieces.filter(
      p => p.kind == 'crag' && !p.down,
    );
    expect(blocks.length).toBeGreaterThan(1);
    for (const p of blocks) {
      const o: number[] = [];
      sculpt(o, p);
      expect(o.every(Number.isFinite)).toBe(true);
      expect(check([p], triangles(o), [p]).bare).toEqual([]);
    }
  }
});

test("a generated map's shelves and pillars draw within SKIN of their boxes, nothing in front", () => {
  for (const seed of [1, 7920, 15839]) {
    const pieces = generated('seraphfall', seed)!.remains!.pieces;
    const shelves = pieces.filter(p => p.kind == 'terrace');
    expect(shelves.length).toBeGreaterThan(3);
    const o: number[] = [];
    for (const p of shelves) {
      sculpt(o, p);
    }
    const { bare, hidden, seen } = check(shelves, triangles(o), pieces);
    expect(bare).toEqual([]);
    expect(hidden).toEqual([]);
    expect(seen).toBeGreaterThan(100);
  }
});
