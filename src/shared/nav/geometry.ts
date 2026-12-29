import { wireHigh, wireSquares } from '../assault/wire';
import { PLAYER_H, PLAYER_R, STEP_H, SWIM_DEPTH } from '../constants/core';
import { LOW_H } from '../constants/movement';
import { ground } from '../relief';
import { surface } from '../physics/control';
import { poolAt } from '../water/pools';
import { bodyTop, near } from '../world';
import type { World } from '../world';
import type { Poly, Rect } from './types';
import { KEEP, MERGE, WADE } from './constants';

export const flat = (ax: number, az: number, bx: number, bz: number): number =>
  Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2);

/** The rectangle r less h: up to four rectangles. */
const cut = (r: Rect, h: Rect): Rect[] => {
  if (h[0] >= r[2] || h[2] <= r[0] || h[1] >= r[3] || h[3] <= r[1]) {
    return [r];
  }
  const out: Rect[] = [];
  const [x0, x1] = [Math.max(r[0], h[0]), Math.min(r[2], h[2])];
  if (h[0] > r[0]) {
    out.push([r[0], r[1], h[0], r[3]]);
  }
  if (h[2] < r[2]) {
    out.push([h[2], r[1], r[2], r[3]]);
  }
  if (h[1] > r[1]) {
    out.push([x0, r[1], x1, h[1]]);
  }
  if (h[3] < r[3]) {
    out.push([x0, h[3], x1, r[3]]);
  }
  return out;
};

/** Rectangles that share a whole side, merged, until none do. */
const merge = (rs: Rect[]): Rect[] => {
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) {
      const [a, b] = [rs[i], rs[j]];
      const m: Rect | undefined =
        a[0] === b[0] && a[2] === b[2] && (a[3] === b[1] || b[3] === a[1])
          ? [a[0], Math.min(a[1], b[1]), a[2], Math.max(a[3], b[3])]
          : a[1] === b[1] && a[3] === b[3] && (a[2] === b[0] || b[2] === a[0])
            ? [Math.min(a[0], b[0]), a[1], Math.max(a[2], b[2]), a[3]]
            : undefined;
      if (m) {
        rs[i] = m;
        rs.splice(j, 1);
        j = i;
      }
    }
  }
  return rs;
};

/** Whether no body stands on the rectangle now: a closed weak spot is on it. */
export const barred = (w: World, p: Poly): boolean =>
  p.weak !== undefined && !w.weak?.[p.weak].open;

/** The height of a rectangle's floor at (x, z). */
export const heightAt = (w: World, p: Poly, x: number, z: number): number =>
  p.r ? ground(w, x, z) : p.y;

/**
 * The relief's ground as rectangles of whole squares, none over the hole, a pit or past the bound:
 * the squares a body stands in (`dry`), or, with `wet`, the deep water's within the bound, where it
 * swims (WorldDef.water; the user, 2026-12-06: the bots swim out to the islets and to a swimmer).
 */
const lowlands = (w: World, wet = false): Rect[] => {
  const r = w.relief;
  if (!r || (wet && w.def.water === undefined)) {
    return [];
  }
  const { x0, z0, cell, nx, nz, hole, pitted, bound } = r;
  const dry = w.def.floor + WADE;
  const [cx, cz, ea, eb] = bound;
  const [mx, mz] = [nx - 1, nz - 1];
  const over = (q: Rect, h: readonly number[]) =>
    q[0] < h[2] && q[2] > h[0] && q[1] < h[3] && q[3] > h[1];
  const free = new Uint8Array(mx * mz);
  for (let j = 0; j < mz; j++) {
    for (let i = 0; i < mx; i++) {
      const q: Rect = [x0 + i * cell, z0 + j * cell, x0 + (i + 1) * cell, z0 + (j + 1) * cell];
      let inside = true;
      let shallow = true;
      for (const [x, z] of [
        [q[0], q[1]],
        [q[2], q[1]],
        [q[0], q[3]],
        [q[2], q[3]],
      ]) {
        inside &&= ((x - cx) / ea) ** 2 + ((z - cz) / eb) ** 2 <= 1;
        shallow &&= ground(w, x, z) >= dry;
      }
      // A square half in the deep water is the swimmers': the walkers' end where all of it is dry.
      const ours = inside && (wet ? !shallow : shallow);
      free[i + j * mx] = +(ours && !over(q, hole) && !pitted[i + j * nx]?.some(p => over(q, p)));
    }
  }
  const out: Rect[] = [];
  for (let j = 0; j < mz; j++) {
    for (let i = 0; i < mx; i++) {
      if (!free[i + j * mx]) {
        continue;
      }
      let a = 1;
      while (i + a < mx && a < MERGE && free[i + a + j * mx]) {
        a++;
      }
      let b = 1;
      while (j + b < mz && b < MERGE) {
        let row = true;
        for (let k = 0; k < a; k++) {
          row &&= !!free[i + k + (j + b) * mx];
        }
        if (!row) {
          break;
        }
        b++;
      }
      for (let l = 0; l < b; l++) {
        free.fill(0, i + (j + l) * mx, i + a + (j + l) * mx);
      }
      out.push([x0 + i * cell, z0 + j * cell, x0 + (i + a) * cell, z0 + (j + b) * cell]);
    }
  }
  return out;
};

/**
 * The floor of a world as rectangles a body's middle may stand on: each brush's top, and the
 * relief's ground, less the footprint of what stands on it within a body's height: kept KEEP off
 * a wall, cut to the edge of a box low enough to step onto (which is a floor of its own). What hangs
 * too low to stand under leaves a floor of its own, gone through crouched (Poly.low).
 */
export const floors = (w: World): Poly[] => {
  const { brushes, floor, fires } = w.def;
  const polys: Poly[] = [];
  const wires = wireSquares(w, PLAYER_R + 0.1);
  /**
   * A rectangle in, what the weak spots (World.weak, all open here: build()) take of it while closed apart, a piece
   * each: the closed ones are barred, and an opening costs no new map.
   */
  const lay = (p: Poly) => {
    let rs = [p.q];
    w.weak?.forEach(({ weak: { min, max } }, k) => {
      // On the relief, its height at the box.
      const y = p.r ? ground(w, (min[0] + max[0]) / 2, (min[2] + max[2]) / 2) : p.y;
      if (max[1] <= y + STEP_H || min[1] >= y + (p.low ? LOW_H : PLAYER_H)) {
        return;
      }
      const h: Rect = [min[0] - KEEP, min[2] - KEEP, max[0] + KEEP, max[2] + KEEP];
      const q: Rect = [
        Math.max(h[0], p.q[0]),
        Math.max(h[1], p.q[1]),
        Math.min(h[2], p.q[2]),
        Math.min(h[3], p.q[3]),
      ];
      if (q[2] - q[0] > 0.1 && q[3] - q[1] > 0.1) {
        rs = rs.flatMap(c => cut(c, h));
        polys.push({ ...p, q, weak: k });
      }
    });
    for (const q of rs) {
      if (rs.length === 1 || (q[2] - q[0] > 0.1 && q[3] - q[1] > 0.1)) {
        polys.push(rs.length === 1 && q === p.q ? p : { ...p, q });
      }
    }
  };
  // `wet`: a rectangle of deep water at the swimming level (Poly.wet).
  const add = (q: Rect, y: number, r: boolean, self: number, wet = false) => {
    // Nobody walks on a pool's bed, nor do the bots dive: its water ends their ways (the caves' drowned tunnel, 2026-12-29).
    const pool = poolAt(w.def, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
    if (pool && y < pool.level - SWIM_DEPTH) {
      return;
    }
    const s = Math.max(q[2] - q[0], q[3] - q[1]) / 2 + KEEP;
    let rs = [q];
    // The floor under what hangs low, and what stands on the floor, to take off it.
    const low: Rect[] = [];
    const solid: Rect[] = [];
    for (const i of near(w, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, s)) {
      const b = brushes[i];
      if (i === self || b.max[0] <= q[0] - KEEP || b.min[0] >= q[2] + KEEP) {
        continue;
      }
      if (b.max[2] <= q[1] - KEEP || b.min[2] >= q[3] + KEEP) {
        continue;
      }
      // The floor under the brush: the highest and the lowest of the ground there, on the relief.
      let [lo, hi] = [y, y];
      if (r) {
        const [ax, az] = [Math.max(q[0], b.min[0]), Math.max(q[1], b.min[2])];
        const [bx, bz] = [Math.min(q[2], b.max[0]), Math.min(q[3], b.max[2])];
        const gs = [
          [ax, az],
          [bx, az],
          [ax, bz],
          [bx, bz],
          [(ax + bx) / 2, (az + bz) / 2],
        ].map(([x, z]) => ground(w, x, z));
        [lo, hi] = [Math.min(...gs), Math.max(...gs)];
      }
      // A bound no body gets over (Brush.sheer) stands to the sky beside every floor.
      const top = bodyTop(b);
      // Under the floor, over a head, or a top no higher: on the relief a slab at its height (both
      // are floor there: a slab half under the ground would leave a hole), on a brush one of the
      // same height listed after this one (one rectangle is enough).
      if (top < lo - 0.05 || b.min[1] >= hi + PLAYER_H - 0.05) {
        continue;
      }
      if (top <= hi + 1e-3 && (r || !(top >= y - 1e-3 && i < self))) {
        continue;
      }
      const k = top - hi <= STEP_H ? 0 : KEEP;
      const h: Rect = [b.min[0] - k, b.min[2] - k, b.max[0] + k, b.max[2] + k];
      rs = rs.flatMap(c => cut(c, h));
      if (!r && !wet && b.min[1] >= y + LOW_H + 0.1) {
        low.push([0, 1, 2, 3].map(n => (n < 2 ? Math.max : Math.min)(h[n], q[n])) as Rect);
      } else {
        solid.push(h);
      }
    }
    // The map's flames (WorldDef.fires): the square round each one a body's middle burns in, on
    // a floor within its height, is no floor, so a bot goes round (the user, 2026-11-29).
    for (const [fx, fy, fz, fr, fh] of fires ?? []) {
      const m = fr + PLAYER_R + 0.1;
      if (fx + m <= q[0] || fx - m >= q[2] || fz + m <= q[1] || fz - m >= q[3]) {
        continue;
      }
      const g = r ? ground(w, fx, fz) : y;
      if (g < fy + fh && g + PLAYER_H > fy) {
        rs = rs.flatMap(c => cut(c, [fx - m, fz - m, fx + m, fz + m]));
      }
    }
    // The landing's barbed wire (AssaultDef.wires): no floor under it either, at its height.
    for (const { q: h, r: run, g } of wires) {
      const [x, z] = [(h[0] + h[2]) / 2, (h[1] + h[3]) / 2];
      if (wireHigh(run, r ? ground(w, x, z) : y, g)) {
        rs = rs.flatMap(c => cut(c, h));
      }
    }
    for (const l of low) {
      for (const c of solid.reduce((a, h) => a.flatMap(v => cut(v, h)), [l])) {
        if (c[2] - c[0] > 2 * PLAYER_R && c[3] - c[1] > 0.1) {
          lay({ q: c, y, low: true });
        }
      }
    }
    for (const c of merge(rs)) {
      const [x, z] = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2];
      // A slab the relief buries is no floor.
      if (c[2] - c[0] > 0.1 && c[3] - c[1] > 0.1 && (r || wet || ground(w, x, z) <= y + 0.05)) {
        lay({ q: c, y, ...(r ? { r } : {}), ...(wet ? { wet } : {}) });
      }
    }
  };
  // The weak spots' brushes, the last ones, are no floor.
  brushes.slice(0, brushes.length - (w.weak?.length ?? 0)).forEach((b, i) => {
    // A road's top (Brush.road) is the vehicles': no floor of a way on foot. A bound's
    // (Brush.sheer) is nobody's: no bot plans over it, no xeno or player comes in on it.
    if (b.max[1] > floor && !b.road && !b.sheer) {
      add([b.min[0], b.min[2], b.max[0], b.max[2]], b.max[1], false, i);
    }
  });
  for (const q of lowlands(w)) {
    add(q, 0, true, -1);
  }
  for (const q of lowlands(w, true)) {
    add(q, surface(w), false, -1, true);
  }
  return polys;
};
