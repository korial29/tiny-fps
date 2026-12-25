// The Jarl's solids given by a distance (a field): his body, the skulls he wears, melted together out
// of simple masses (data/body.ts), and the mesh of one: a net over the cells its surface crosses
// (naive surface nets), one half worked out and mirrored.
import { add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Flesh } from './data/body';

export type Field = (x: number, y: number, z: number) => number;

/** The nearer of two distances, melted over `k`. */
export const melt = (a: number, b: number, k: number): number => {
  if (k <= 0) {
    return Math.min(a, b);
  }
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** What is left of `a` once `b` is cut out of it, the edge rounded over `k`. */
export const carve = (a: number, b: number, k: number): number => -melt(-a, b, k);

/** The distance to one mass or muscle. */
export const fleshy = (m: Flesh): Field => {
  if ('at' in m) {
    const [cx, cy, cz] = m.at;
    const [rx, ry, rz] = m.size.map(v => 1 / v);
    return (x, y, z) => {
      const [u, v, w] = [(x - cx) * rx, (y - cy) * ry, (z - cz) * rz];
      const k0 = Math.sqrt(u * u + v * v + w * w);
      const k1 = Math.sqrt((u * rx) ** 2 + (v * ry) ** 2 + (w * rz) ** 2);
      return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(...m.size);
    };
  }
  const [ax, ay, az] = m.a;
  const [dx, dy, dz] = sub(m.b, m.a);
  const l = 1 / (dx * dx + dy * dy + dz * dz);
  const [r0, r1] = m.r;
  const swell = m.swell ?? 0;
  const [fx, fy, fz] = m.flat ? unit(m.flat[0]) : [0, 0, 0];
  const thin = m.flat ? 1 / m.flat[1] - 1 : 0;
  return (x, y, z) => {
    let [px, py, pz] = [x - ax, y - ay, z - az];
    const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) * l));
    [px, py, pz] = [px - dx * t, py - dy * t, pz - dz * t];
    if (thin) {
      const o = (px * fx + py * fy + pz * fz) * thin;
      [px, py, pz] = [px + fx * o, py + fy * o, pz + fz * o];
    }
    return Math.sqrt(px * px + py * py + pz * pz) - r0 - (r1 - r0) * t - swell * 4 * t * (1 - t);
  };
};

/** A ball no part of `m` leaves (its middle and radius), and the least its distance grows for a metre away from it. */
const round = (m: Flesh): [number, number, number, number, number] => {
  if ('at' in m) {
    const [min, max] = [Math.min(...m.size), Math.max(...m.size)];
    return [...m.at, max, min / max];
  }
  const c = add(m.a, sub(m.b, m.a).map(v => v / 2) as Vec3);
  return [...c, Math.hypot(...sub(m.b, m.a)) / 2 + Math.max(...m.r) + (m.swell ?? 0), 1];
};

/** All of `list` melted together in order. */
export const mass = (list: Flesh[]): Field => {
  const parts = list.map(fleshy);
  const ks = list.map(m => m.k);
  const balls = new Float64Array(list.flatMap(round));
  return (x, y, z) => {
    let d = parts[0](x, y, z);
    for (let i = 1; i < parts.length; i++) {
      const k = ks[i];
      // Too far from it to melt into it: the distance is what it was, to the bit.
      const [u, v, w] = [x - balls[5 * i], y - balls[5 * i + 1], z - balls[5 * i + 2]];
      const past = (d + k) / balls[5 * i + 4] + balls[5 * i + 3] + 1e-6;
      if (past <= 0 || u * u + v * v + w * w < past * past) {
        d = melt(d, parts[i](x, y, z), k);
      }
    }
    return d;
  };
};

/** The way out of the field at `p`, unit. */
export const wayOut = (f: Field, [x, y, z]: Vec3, e = 0.004): Vec3 =>
  unit([
    f(x + e, y, z) - f(x - e, y, z),
    f(x, y + e, z) - f(x, y - e, z),
    f(x, y, z + e) - f(x, y, z - e),
  ]);

/** From `p` along the unit `d`, the first point `off` out of the field: from outside coming in. */
export const meet = (f: Field, p: Vec3, d: Vec3, off = 0, far = 1): Vec3 => {
  let t = 0;
  for (let i = 0; i < 40 && t < far; i++) {
    const h = f(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t) - off;
    if (h < 0.0006) {
      break;
    }
    t += h * 0.85;
  }
  return add(p, d.map(v => v * Math.min(t, far)) as Vec3);
};

/** A mesh by its points: their normals, and three indices a triangle. Its first `half` points are his right's; the mirror of each is `mirror[i]`. */
export interface Net {
  p: Vec3[];
  n: Vec3[];
  t: number[];
}

/** The blocks of cells looked at first, a side: one far from the surface is skipped whole. */
const BLOCK = 4;

/**
 * The surface of `f` in the box `lo` to `hi`, `cell` fine. The field is the same on its two sides
 * (x and -x): the right one is worked out, `lo`'s x 0, and mirrored.
 */
export const net = (f: Field, lo: Vec3, hi: Vec3, cell: number): Net => {
  const [nx, ny, nz] = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / cell / BLOCK) * BLOCK);
  const [sx, sy] = [nx + 1, ny + 1];
  const at = (i: number, j: number, k: number) => i + sx * (j + sy * k);
  const d = new Float32Array(sx * sy * (nz + 1)).fill(1);
  const reach = cell * BLOCK * 0.87 * 1.35;
  const seen = new Uint8Array(d.length);
  for (let bk = 0; bk < nz; bk += BLOCK) {
    for (let bj = 0; bj < ny; bj += BLOCK) {
      for (let bi = 0; bi < nx; bi += BLOCK) {
        const [x, y, z] = [bi, bj, bk].map((b, c) => lo[c] + (b + BLOCK / 2) * cell);
        const mid = f(x, y, z);
        const off = Math.abs(mid) > reach;
        for (let k = bk; k <= bk + BLOCK; k++) {
          for (let j = bj; j <= bj + BLOCK; j++) {
            for (let i = bi; i <= bi + BLOCK; i++) {
              const o = at(i, j, k);
              if (seen[o]) {
                continue;
              }
              if (off) {
                d[o] = mid;
              } else {
                d[o] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
                seen[o] = 1;
              }
            }
          }
        }
      }
    }
  }
  const out: Net = { p: [], n: [], t: [] };
  const own = new Int32Array(d.length).fill(-1);
  /** The point of the cell (i, j, k): its right one, or the left one's index, one on. */
  const point = (i: number, j: number, k: number): number => {
    const left = i < 0;
    const o = at(left ? -1 - i : i, j, k);
    if (own[o] < 0) {
      own[o] = out.p.length;
      let [n, x, y, z] = [0, 0, 0, 0];
      const c = left ? -1 - i : i;
      for (let e = 0; e < 12; e++) {
        const along = e >> 2;
        const [u, v] = [e & 1, (e >> 1) & 1];
        const a = along === 0 ? [0, u, v] : along === 1 ? [u, 0, v] : [u, v, 0];
        const p = d[at(c + a[0], j + a[1], k + a[2])];
        const b = [...a];
        b[along] = 1;
        const q = d[at(c + b[0], j + b[1], k + b[2])];
        if (p < 0 !== q < 0) {
          const t = p / (p - q);
          const w = a.map((s, m) => s + (m === along ? t : 0));
          [n, x, y, z] = [n + 1, x + w[0], y + w[1], z + w[2]];
        }
      }
      const s = cell / (n || 1);
      let p: Vec3 = [lo[0] + c * cell + x * s, lo[1] + j * cell + y * s, lo[2] + k * cell + z * s];
      let m = wayOut(f, p);
      // Onto the surface itself: rounder than the cells' means.
      const h = Math.max(-cell / 2, Math.min(cell / 2, f(...p)));
      p = add(p, m.map(v => -v * h) as Vec3);
      m = wayOut(f, p);
      out.p.push(p, [-p[0], p[1], p[2]]);
      out.n.push(m, [-m[0], m[1], m[2]]);
    }
    return own[o] + +left;
  };
  const mirror = (q: number) => q ^ 1;
  const quad = (a: number, b: number, c: number, e: number, turned: boolean, both: boolean) => {
    const q = turned ? [a, e, c, b] : [a, b, c, e];
    out.t.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    if (both) {
      const r = q.map(mirror).reverse();
      out.t.push(r[0], r[1], r[2], r[0], r[2], r[3]);
    }
  };
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = d[at(i, j, k)] < 0;
        if (j && k && a !== d[at(i + 1, j, k)] < 0) {
          quad(
            point(i, j - 1, k - 1),
            point(i, j, k - 1),
            point(i, j, k),
            point(i, j - 1, k),
            !a,
            true,
          );
        }
        if (k && a !== d[at(i, j + 1, k)] < 0) {
          quad(
            point(i - 1, j, k - 1),
            point(i - 1, j, k),
            point(i, j, k),
            point(i, j, k - 1),
            !a,
            i > 0,
          );
        }
        if (j && a !== d[at(i, j, k + 1)] < 0) {
          quad(
            point(i - 1, j - 1, k),
            point(i, j - 1, k),
            point(i, j, k),
            point(i - 1, j, k),
            !a,
            i > 0,
          );
        }
      }
    }
  }
  return out;
};
