// The ninja's side panels (the user, 2026-12-25, in place of the skirt round his hips and back): a
// dark cloth on each hip bound in leather, and on the right one a pouch hung from slanted leather
// straps. Each hangs on chains (hang.ts), a grid of points a frame; what is on it is laid out once in
// the panel's own shares across and down (laid()), and goes where the grid goes. No allocation.
import { STRIDE, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { LEATHER } from '../../armor/data/ninja';
import { room } from '../../verts';
import type { Out } from '../../verts';
import {
  BINDING,
  PANEL,
  PANEL_CLOTH,
  POUCH,
  POUCH_CLOTH,
  POUCH_STRAP,
  POUCH_STRAPS,
} from '../data/cloth';
import { HIPS } from '../data/sash';
import { CHAIN, V, hang, spin } from './hang';

/** The numbers of a corner: across and down the panel (shares), how far out (m), its normal across, down and out, its colour. */
const KNOT = 9;

/** The panel of the side `side` (0 the left, 1 the right, with the pouch) laid out at the level `level`. */
const laid = (level: number, side: number) => {
  const out: number[] = [];
  const [cols, rows] = [PANEL.cols[level] - 1, PANEL.rows[level]];
  const OUTWARD: Vec3 = [0, 0, 1];
  /** How far down its foot is at `u` across: shorter at the back, its corners rounded. */
  const foot = (u: number) => 1 - PANEL.slant * u - PANEL.round * Math.abs(2 * u - 1) ** 5;
  const put = (p: number[], n: Vec3, rgb: number[]) => out.push(...p, ...n, ...rgb);
  const quad = (c: number[][], rgb: number[], n: Vec3[] = c.map(() => OUTWARD)) =>
    [0, 1, 2, 0, 2, 3].forEach(i => put(c[i], n[i], rgb));
  const on = (u: number, v: number, h: number) => [u, v * foot(u), h];
  const { u: bu, v: bv, up } = BINDING;
  const dark = LEATHER.map(c => c * 0.72);
  for (let c = 0; c < cols; c++) {
    const [u0, u1] = [c / cols, (c + 1) / cols];
    for (let r = 0; r < rows; r++) {
      const [v0, v1] = [r / rows, (r + 1) / rows];
      quad([on(u0, v0, 0), on(u1, v0, 0), on(u1, v1, 0), on(u0, v1, 0)], PANEL_CLOTH);
    }
    quad([on(u0, 1 - bv, up), on(u1, 1 - bv, up), on(u1, 1, up), on(u0, 1, up)], dark);
  }
  for (const [u0, u1] of [
    [0, bu],
    [1 - bu, 1],
  ]) {
    for (let r = 0; r < rows; r++) {
      const [v0, v1] = [r / rows, (r + 1) / rows];
      quad([on(u0, v0, up), on(u1, v0, up), on(u1, v1, up), on(u0, v1, up)], LEATHER);
    }
  }
  if (!side) {
    return Float64Array.from(out);
  }
  // The straps, then the pouch over their ends.
  for (const [[u0, v0], [u1, v1]] of POUCH_STRAPS) {
    const n = [8, 4, 1][level];
    for (let i = 0; i < n; i++) {
      const at = (t: number, s: number) => [
        Math.min(Math.max(u0 + (u1 - u0) * t + s * POUCH_STRAP.half, 0), 1),
        Math.max(v0 + (v1 - v0) * t + s * POUCH_STRAP.half * 0.6, 0),
        POUCH_STRAP.up,
      ];
      const [a, b] = [i / n, (i + 1) / n];
      quad([at(a, -1), at(a, 1), at(b, 1), at(b, -1)], LEATHER);
    }
  }
  const { at, half, deep, square, flap } = POUCH;
  const round = POUCH.round[level];
  /** A point of its outline at the turn `a`, `k` of its size, `h` out. */
  const rim = (a: number, k: number, h: number) => {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const r = k * (Math.abs(s) ** square + Math.abs(c) ** square) ** (-1 / square);
    return [at[0] + half[0] * r * s, at[1] + half[1] * r * c, h];
  };
  const way = (a: number, lift: number): Vec3 => unit([Math.sin(a), Math.cos(a), lift]);
  const flapped = POUCH_CLOTH.map(c => c * 0.62);
  for (let i = 0; i < round; i++) {
    const [a, b] = [i, i + 1].map(k => ((k + 0.5) / round) * 2 * Math.PI);
    // Its flap over its upper half, a shade darker; v goes down, so the top is at the turn pi.
    const rgb = Math.cos((a + b) / 2) < -flap ? flapped : POUCH_CLOTH;
    const [n0, n1] = [way(a, 0.15), way(b, 0.15)];
    const [m0, m1] = [way(a, 1.6), way(b, 1.6)];
    quad([rim(a, 1, 0), rim(b, 1, 0), rim(b, 1, deep * 0.7), rim(a, 1, deep * 0.7)], rgb, [
      n0,
      n1,
      n1,
      n0,
    ]);
    const [p, q] = [rim(a, 0.84, deep), rim(b, 0.84, deep)];
    quad([rim(a, 1, deep * 0.7), rim(b, 1, deep * 0.7), q, p], rgb, [n0, n1, m1, m0]);
    put(p, m0, rgb);
    put(q, m1, rgb);
    put([at[0], at[1], deep * 1.06], OUTWARD, rgb);
  }
  // The flap's foot, bound in leather.
  const y = at[1] + half[1] * flap;
  const [l, r, h] = [at[0] - half[0] * 0.8, at[0] + half[0] * 0.8, deep * 1.09];
  quad(
    [
      [l, y - 0.025, h],
      [r, y - 0.025, h],
      [r, y + 0.012, h],
      [l, y + 0.012, h],
    ],
    LEATHER,
  );
  return Float64Array.from(out);
};
const made = [0, 1, 2].map(level => [0, 1].map(side => laid(level, side)));

/** A panel's grid of a frame in the pelvis' frame, a column after the other: its points and its normals, three numbers each. */
const SIZE = 3 * Math.max(...PANEL.cols) * (Math.max(...PANEL.rows) + 1);
const GRID = new Float64Array(SIZE);
const NORMAL = new Float64Array(SIZE);

/** Hangs the panel of the side `side` into GRID and NORMAL. */
const hung = (b: number, side: number, nc: number, nr: number) => {
  const [a0, a1] = PANEL.ends[side];
  const waist = HIPS.waist[b];
  for (let c = 0; c < nc; c++) {
    const an = ((a0 + ((a1 - a0) * c) / (nc - 1)) * Math.PI) / 180;
    const sn = Math.sin(an);
    const cs = Math.cos(an);
    const d = waist[cs > 0 ? 1 : 2] + PANEL.off;
    const wd = waist[0] + PANEL.off;
    // The way out of the waist's ellipse there, level.
    let ux = sn / wd;
    let uz = -cs / d;
    const ul = Math.sqrt(ux * ux + uz * uz);
    ux /= ul;
    uz /= ul;
    const flare = PANEL.flare * uz ** 4;
    const clear = PANEL.clear - PANEL.side * ux ** 4;
    const hem = PANEL.clear - PANEL.hem * ux ** 4;
    hang(
      wd * sn,
      HIPS.y,
      -d * cs,
      ux,
      uz,
      nr,
      PANEL.len,
      flare,
      PANEL.off,
      clear,
      0,
      c * 1.7 + side,
      hem,
    );
    for (let i = 0; i < (nr + 1) * 3; i++) {
      GRID[c * (nr + 1) * 3 + i] = CHAIN[i];
    }
  }
  // The left's columns go the other way round: its normals too.
  const s = side ? 1 : -1;
  for (let c = 0; c < nc; c++) {
    for (let r = 0; r <= nr; r++) {
      const o = (c * (nr + 1) + r) * 3;
      const l = (Math.max(c - 1, 0) * (nr + 1) + r) * 3;
      const g = (Math.min(c + 1, nc - 1) * (nr + 1) + r) * 3;
      const u = (c * (nr + 1) + Math.max(r - 1, 0)) * 3;
      const dn = (c * (nr + 1) + Math.min(r + 1, nr)) * 3;
      const ax = GRID[g] - GRID[l];
      const ay = GRID[g + 1] - GRID[l + 1];
      const az = GRID[g + 2] - GRID[l + 2];
      const bx = GRID[dn] - GRID[u];
      const by = GRID[dn + 1] - GRID[u + 1];
      const bz = GRID[dn + 2] - GRID[u + 2];
      const nx = ay * bz - az * by;
      const ny = az * bx - ax * bz;
      const nz = ax * by - ay * bx;
      const nl = (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) * s;
      NORMAL[o] = nx / nl;
      NORMAL[o + 1] = ny / nl;
      NORMAL[o + 2] = nz / nl;
    }
  }
};

/** Appends both panels for the build `b`'s pelvis at `at` (settle() first). */
export const panels = (out: Out, at: Vec3, b: number, level: number) => {
  const [nc, nr] = [PANEL.cols[level], PANEL.rows[level]];
  for (let side = 0; side < 2; side++) {
    hung(b, side, nc, nr);
    const K = made[level][side];
    let w = out.length;
    const a = room(out, (K.length / KNOT) * STRIDE);
    for (let i = 0; i < K.length; i += KNOT) {
      // Its cell, and where in it.
      const c = Math.min(Math.floor(K[i] * (nc - 1)), nc - 2);
      const r = Math.min(Math.floor(K[i + 1] * nr), nr - 1);
      const u = K[i] * (nc - 1) - c;
      const v = K[i + 1] * nr - r;
      const o = (c * (nr + 1) + r) * 3;
      const g = o + (nr + 1) * 3;
      const [w0, w1, w2, w3] = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
      const h = K[i + 2];
      // Out of the cloth there, and across and down it.
      const nx = NORMAL[o] * w0 + NORMAL[g] * w1 + NORMAL[o + 3] * w2 + NORMAL[g + 3] * w3;
      const ny = NORMAL[o + 1] * w0 + NORMAL[g + 1] * w1 + NORMAL[o + 4] * w2 + NORMAL[g + 4] * w3;
      const nz = NORMAL[o + 2] * w0 + NORMAL[g + 2] * w1 + NORMAL[o + 5] * w2 + NORMAL[g + 5] * w3;
      spin(
        GRID[o] * w0 + GRID[g] * w1 + GRID[o + 3] * w2 + GRID[g + 3] * w3 + nx * h,
        GRID[o + 1] * w0 + GRID[g + 1] * w1 + GRID[o + 4] * w2 + GRID[g + 4] * w3 + ny * h,
        GRID[o + 2] * w0 + GRID[g + 2] * w1 + GRID[o + 5] * w2 + GRID[g + 5] * w3 + nz * h,
        1,
      );
      a[w] = at[0] + V[0];
      a[w + 1] = at[1] + V[1];
      a[w + 2] = at[2] + V[2];
      const ku =
        K[i + 3] /
        (Math.hypot(GRID[g] - GRID[o], GRID[g + 1] - GRID[o + 1], GRID[g + 2] - GRID[o + 2]) || 1);
      const kv =
        K[i + 4] /
        (Math.hypot(GRID[o + 3] - GRID[o], GRID[o + 4] - GRID[o + 1], GRID[o + 5] - GRID[o + 2]) ||
          1);
      const kn = K[i + 5];
      const mx = nx * kn + (GRID[g] - GRID[o]) * ku + (GRID[o + 3] - GRID[o]) * kv;
      const my = ny * kn + (GRID[g + 1] - GRID[o + 1]) * ku + (GRID[o + 4] - GRID[o + 1]) * kv;
      const mz = nz * kn + (GRID[g + 2] - GRID[o + 2]) * ku + (GRID[o + 5] - GRID[o + 2]) * kv;
      const ml = Math.sqrt(mx * mx + my * my + mz * mz) || 1;
      spin(mx / ml, my / ml, mz / ml, 1);
      a[w + 3] = V[0];
      a[w + 4] = V[1];
      a[w + 5] = V[2];
      a[w + 6] = K[i + 6];
      a[w + 7] = K[i + 7];
      a[w + 8] = -1;
      a[w + 9] = K[i + 8];
      w += STRIDE;
    }
    out.length = w;
  }
};
