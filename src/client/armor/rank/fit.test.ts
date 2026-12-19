// The combat helmet's lower pieces on the head they are drawn on (the user, 2026-12-19, second
// look): the cheek frame's strap on the chin and close beside the jaw, never inside the skin; the
// ear guards round the head clear of it, ears included, and not much wider than the face. On the
// man's and the woman's close skins at rest, in the head joint's frame (the woman's helmet is
// drawn HEAD_SCALE smaller: her skin is measured in its frame).
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec3 } from '../../mesh';
import { STRIDE, cross, dot, sub } from '../../mesh';
import { JOINT, rest, solve, turn } from '../../rig';
import type { Quat } from '../../rig';
import type { Solved } from '../../pose/report/angles';
import { load, replay } from '../../pose/report/run';
import { body, skin } from '../../skin/pose';
import { palette } from '../../skin/head';
import { HEAD_SCALE } from '../../hair/constants';
import { CHEEK, HELMET_DETAIL } from './data';
import { earGuards, strap, strapPath } from './guard';

interface Tri {
  a: Vec3;
  b: Vec3;
  c: Vec3;
  n: Vec3;
}

/** The head's and the neck's triangles of the close skin of `build` in `pose` (at rest when absent), in its helmet's frame. */
const headOf = (build: number, pose: Solved = solve(rest([0, 0, 0], 0, build))): Tri[] => {
  const out: number[] = [];
  skin(out, body(3, build), pose, palette([0.9, 0.2, 0.1]));
  const at = pose.pos[JOINT.HEAD];
  const q = pose.rot[JOINT.HEAD];
  const inv: Quat = [-q[0], -q[1], -q[2], q[3]];
  const k = build ? HEAD_SCALE : 1;
  const v = (i: number): Vec3 =>
    turn(inv, [0, 1, 2].map(j => (out[i * STRIDE + j] - at[j]) / k) as Vec3);
  const nm = (i: number): Vec3 => turn(inv, [3, 4, 5].map(j => out[i * STRIDE + j]) as Vec3);
  const tris: Tri[] = [];
  for (let i = 0; i < out.length / STRIDE; i += 3) {
    const [a, b, c] = [v(i), v(i + 1), v(i + 2)];
    if ([a, b, c].some(p => p[1] < -0.075 || p[1] > 0.13)) {
      continue;
    }
    const n = cross(sub(b, a), sub(c, a));
    const m = nm(i);
    tris.push({ a, b, c, n: dot(n, m) < 0 ? (n.map(x => -x) as Vec3) : n });
  }
  return tris;
};

/** The closest point to `p` on the triangle a b c (Ericson's). */
const closest = (p: Vec3, a: Vec3, b: Vec3, c: Vec3): Vec3 => {
  const ab = sub(b, a);
  const ac = sub(c, a);
  const ap = sub(p, a);
  const d1 = dot(ab, ap);
  const d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) {
    return a;
  }
  const bp = sub(p, b);
  const d3 = dot(ab, bp);
  const d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) {
    return b;
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    return [a[0] + ab[0] * v, a[1] + ab[1] * v, a[2] + ab[2] * v];
  }
  const cp = sub(p, c);
  const d5 = dot(ab, cp);
  const d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) {
    return c;
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    return [a[0] + ac[0] * w, a[1] + ac[1] * w, a[2] + ac[2] * w];
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return [b[0] + (c[0] - b[0]) * w, b[1] + (c[1] - b[1]) * w, b[2] + (c[2] - b[2]) * w];
  }
  const den = 1 / (va + vb + vc);
  const v = vb * den;
  const w = vc * den;
  return [0, 1, 2].map(i => a[i] + ab[i] * v + ac[i] * w) as Vec3;
};

/**
 * The signed distance from `p` to the skin `tris`: less than 0 inside, by the nearest triangle's
 * side (within 1.5 cm only: farther, the nearest may be an ear's back, and a piece that went in
 * deeper would show shallower points first).
 */
const gap = (tris: Tri[], p: Vec3) => {
  let best = Infinity;
  let sign = 1;
  for (const t of tris) {
    const q = closest(p, t.a, t.b, t.c);
    const d = Math.hypot(...sub(p, q));
    if (d < best) {
      best = d;
      sign = d < 0.015 && dot(sub(p, q), t.n) < 0 ? -1 : 1;
    }
  }
  return best * sign;
};

const points = (v: number[]): Vec3[] =>
  Array.from({ length: v.length / STRIDE }, (_, i) => [
    v[i * STRIDE],
    v[i * STRIDE + 1],
    v[i * STRIDE + 2],
  ]);

const heads = [headOf(0), headOf(1)];

describe("the combat helmet's fit", () => {
  beforeAll(load);

  for (const build of [0, 1]) {
    const who = build ? 'the woman' : 'the man';
    const tris = heads[build];

    it(`lays the chin strap on ${who}'s chin and the uprights beside the jaw, never inside`, () => {
      const v: number[] = [];
      strap(v, HELMET_DETAIL[2], build);
      const ds = points(v).map(p => [gap(tris, p), ...p]);
      const least = Math.min(...ds.map(d => d[0]));
      const path = strapPath(build);
      // The middle line's gap to the skin less the strap's half thickness: its inner face's.
      const along = Array.from({ length: 21 }, (_, i) => 0.12 + (i / 20) * 0.38).map(
        s => gap(tris, path(s)) - CHEEK.thick,
      );
      const chin = gap(tris, path(0.5)) - CHEEK.thick;
      console.log(
        who,
        'strap least',
        least.toFixed(4),
        'chin',
        chin.toFixed(4),
        'line',
        along.map(d => d.toFixed(4)).join(' '),
      );
      expect(least).toBeGreaterThan(0.0005);
      expect(chin).toBeLessThan(0.0045);
      expect(Math.max(...along)).toBeLessThan(0.006);
    });

    it(`keeps the cheek frame off ${who}'s jaw and neck through a run`, () => {
      const v: number[] = [];
      strap(v, HELMET_DETAIL[1], build);
      const ps = points(v);
      let least = Infinity;
      replay({ role: 'marine', move: 'run', frames: 12, build }, ({ s }) => {
        const near = headOf(build, s).filter(t => t.a[1] < 0.02);
        least = Math.min(least, ...ps.map(p => gap(near, p)));
      });
      console.log(who, 'run strap least', least.toFixed(4));
      expect(least).toBeGreaterThan(0.0005);
    });

    it(`hangs the ear guards clear of ${who}'s head, not much wider than the face`, () => {
      const v: number[] = [];
      earGuards(v, HELMET_DETAIL[2]);
      const ps = points(v);
      const ds = ps.map(p => [gap(tris, p), ...p]);
      const least = Math.min(...ds.map(d => d[0]));
      const wide = Math.max(...ps.map(p => Math.abs(p[0])));
      console.log(who, 'guard least', least.toFixed(4), 'half width', wide.toFixed(4));
      expect(least).toBeGreaterThan(0.003);
      expect(wide).toBeLessThan(0.112);
    });
  }
});
