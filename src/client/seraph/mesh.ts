// Seraphfall's sculpture (docs/SERAPH.md): the shapes every family is made of. All of them are
// grids of vertices with smooth normals: a tube along a path, an ellipsoid, a box with round edges.
// Built once at load into the map's static vertices (render/scene.ts Decor.land). The grid, the
// frames and the tube along a path are the kit's (shape/grid.ts, shape/sweep.ts), designed from
// this file's.
import { STRIDE, cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { ease } from '../shape/ease';
import { grid } from '../shape/grid';
import { along } from '../shape/vec';
import { ROUND } from './constants';
import { unturned } from './matter';
import type { Vert } from './types';

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
export const tone = (a: number[], k: number) => a.map(v => v * k);

const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** A number in 0 to 1 that changes with `i`: what one feather, one link has of its own. */
export const rnd = (i: number, k = 0) => hash(i, k, 7.3);
/** Smooth noise in 0 to 1, a metre a cell: the mottle of bone and iron, read at the vertices. */
export const noise = ([x, y, z]: Vec3, k = 1) => {
  [x, y, z] = [x * k, y * k, z * k];
  const [i, j, l] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - l)];
  const at = (a: number, b: number, c: number) => hash(i + a, j + b, l + c);
  const row = (b: number, c: number) => lerp(at(0, b, c), at(1, b, c), u);
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w);
};

/** One vertex in the renderer's format (mesh.ts STRIDE): a flat colour on the layer `layer`. */
export const put = (o: number[], [p, n, c]: Vert, layer = -1) => {
  o.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], layer, c[2]);
};

/**
 * Smooth normals for the triangles of `o` from the float `from` on: a vertex takes the mean of the
 * faces that meet at its place and turn less than the crease from its own (their cosine over
 * `crease`), weighted by their area. Places are told apart to 4 mm.
 */
export const soften = (o: number[], from = 0, crease = 0.45, to = o.length) => {
  const n = Math.floor((to - from) / (3 * STRIDE));
  const f = new Float32Array(n * 3);
  const g = new Float32Array(n * 3);
  const at = new Map<number, number[]>();
  const key = (i: number) =>
    (Math.round((o[i] + 128) * 250) * 131072 + Math.round((o[i + 1] + 128) * 250)) * 131072 +
    Math.round((o[i + 2] + 128) * 250);
  for (let t = 0; t < n; t++) {
    const i = from + t * 3 * STRIDE;
    const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(d => o[i + k * STRIDE + d]) as Vec3);
    const m = cross(
      [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
    );
    // The grid's triangles are wound either way: a face looks the way its vertices' normals do.
    const way = m[0] * o[i + 3] + m[1] * o[i + 4] + m[2] * o[i + 5] < 0 ? -1 : 1;
    const l = Math.hypot(...m) || 1;
    for (let d = 0; d < 3; d++) {
      f[t * 3 + d] = m[d] * way;
      g[t * 3 + d] = (m[d] * way) / l;
    }
    for (let k = 0; k < 3; k++) {
      const q = key(i + k * STRIDE);
      const list = at.get(q);
      if (list) {
        list.push(t);
      } else {
        at.set(q, [t]);
      }
    }
  }
  for (let t = 0; t < n; t++) {
    for (let k = 0; k < 3; k++) {
      const i = from + (t * 3 + k) * STRIDE;
      let [x, y, z] = [0, 0, 0];
      for (const u of at.get(key(i))!) {
        if (
          g[t * 3] * g[u * 3] + g[t * 3 + 1] * g[u * 3 + 1] + g[t * 3 + 2] * g[u * 3 + 2] >
          crease
        ) {
          x += f[u * 3];
          y += f[u * 3 + 1];
          z += f[u * 3 + 2];
        }
      }
      const l = Math.hypot(x, y, z);
      if (l > 0) {
        o[i + 3] = x / l;
        o[i + 4] = y / l;
        o[i + 5] = z / l;
      }
    }
  }
};

/** An ellipsoid round `c`, half-widths `r` along `axes` (the world's by default), `n` rings from pole to pole (along the second axis) and twice as many round; only the rings from `from` to `to`. */
export const ball = (
  o: number[],
  c: Vec3,
  r: Vec3,
  n: number,
  paint: (p: Vec3, m: Vec3) => number[],
  axes: Vec3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  layer = -1,
  [from, to]: number[] = [0, n],
) => {
  const turn = (v: Vec3): Vec3 =>
    [0, 1, 2].map(d => axes[0][d] * v[0] + axes[1][d] * v[1] + axes[2][d] * v[2]) as Vec3;
  grid(
    o,
    to - from,
    2 * n,
    (i, j) => {
      const [la, lo] = [((i + from) / n) * Math.PI, ((j % (2 * n)) / n) * Math.PI];
      const s: Vec3 = [Math.sin(la) * Math.cos(lo), Math.cos(la), Math.sin(la) * Math.sin(lo)];
      const d = turn([s[0] * r[0], s[1] * r[1], s[2] * r[2]]);
      const p: Vec3 = [c[0] + d[0], c[1] + d[1], c[2] + d[2]];
      const m = unit(turn([s[0] / r[0], s[1] / r[1], s[2] / r[2]]));
      return [p, m, paint(p, m)];
    },
    layer,
  );
};

export type BoxLook = {
  /** The colour at `p` (the place before `warp`), `edge` 0 on a face to 1 on the round of an edge, the face looking along `d`. */
  paint: (p: Vec3, edge: number, d: Vec3) => number[];
  /** The edges' radius and how many steps round a quarter of it. */
  r?: number;
  n?: number;
  /** How many spans each axis's flat is cut in: what `warp` has to bend. */
  seg?: number[];
  /** The same for the underside alone (x, z): coarser than the top, which carries the detail. */
  under?: number[];
  /** Moves a vertex: the faces nobody touches bulge, taper, hang. */
  warp?: (p: Vec3) => Vec3;
  /** Leans a normal once it is smooth, by the vertex's place before `warp`: grooves on a flat face. */
  tilt?: (p: Vec3, n: Vec3) => Vec3;
  layer?: number;
};

/**
 * The box from `lo` to `hi` with every edge rounded and every corner a piece of a sphere: each
 * face a grid whose rim turns a quarter of the round, so that two faces meet along the middle of
 * an edge with one normal. Within 0.41 r of the box everywhere unless `warp` moves it.
 */
export const rbox = (o: number[], lo: Vec3, hi: Vec3, look: BoxLook) => {
  const { r: want = ROUND, n = 2, seg = [1, 1, 1], paint, warp, tilt, layer = -1 } = look;
  const r = Math.min(want, ...hi.map((h, i) => (h - lo[i]) / 2));
  // Each axis's stations: where the round's centre is, and how far the round has turned.
  const stations = (seg: number[]) =>
    [0, 1, 2].map(a => {
      const out: number[][] = [];
      for (let i = 0; i < n; i++) {
        out.push([lo[a] + r, (-Math.PI / 4) * (1 - i / n)]);
      }
      for (let i = 0; i <= seg[a]; i++) {
        out.push([lerp(lo[a] + r, hi[a] - r, i / seg[a]), 0]);
      }
      for (let i = 1; i <= n; i++) {
        out.push([hi[a] - r, ((Math.PI / 4) * i) / n]);
      }
      return out;
    });
  const fine = stations(seg);
  // The underside's own stations: where it meets the flanks their finer ones stand on its chords,
  // a hairline seen only from under the slab.
  const coarse = look.under ? stations([look.under[0], seg[1], look.under[1]]) : fine;
  const start = o.length;
  const was: Vec3[] = [];
  for (let a = 0; a < 3; a++) {
    const [p, q] = [(a + 1) % 3, (a + 2) % 3];
    for (const s of [-1, 1]) {
      const st = a == 1 && s < 0 ? coarse : fine;
      const got: Vec3[] = [];
      grid(
        o,
        st[p].length - 1,
        st[q].length - 1,
        (i, j) => {
          const d: Vec3 = [0, 0, 0];
          const c: Vec3 = [0, 0, 0];
          [d[a], d[p], d[q]] = [s, Math.tan(st[p][i][1]), Math.tan(st[q][j][1])];
          [c[a], c[p], c[q]] = [s > 0 ? hi[a] - r : lo[a] + r, st[p][i][0], st[q][j][0]];
          const m = unit(d);
          const at = along(c, m, r);
          const face: Vec3 = [0, 0, 0];
          face[a] = s;
          const edge = Math.max(Math.abs(st[p][i][1]), Math.abs(st[q][j][1])) / (Math.PI / 4);
          got[i * st[q].length + j] = at;
          return [warp ? warp(at) : at, m, paint(at, edge, face)];
        },
        layer,
        (i, j) => was.push(got[i * st[q].length + j]),
      );
    }
  }
  if (warp) {
    soften(o, start);
  }
  if (tilt) {
    was.forEach((p, k) => {
      const i = start + k * STRIDE;
      const m = unit(tilt(p, [o[i + 3], o[i + 4], o[i + 5]]));
      [o[i + 3], o[i + 4], o[i + 5]] = m;
    });
  }
};

/** A copy of the vertices `v` mirrored across z = `mid`: the other wing. */
export const mirrored = (v: number[], mid: number): number[] => {
  const out = v.slice();
  for (let i = 0; i < out.length; i += STRIDE) {
    out[i + 2] = 2 * mid - out[i + 2];
    out[i + 5] = -out[i + 5];
    out[i + 8] = unturned(out[i + 8]);
  }
  return out;
};
