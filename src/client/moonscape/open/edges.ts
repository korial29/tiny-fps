// The open Tranquility's built edges, drawn: the raised pads' sides with their struts, the bridges'
// girders, the guards on both, panels under a coping with a light in it; the ramps and the guards along
// their slope. The bare ground's edges are the banks' (ground.ts).
import type { OpenDef, Wall } from '../../../shared/gen/open/types';
import { WALL_H, WALL_T } from '../../../shared/gen/open/data';
import { DECK, FOOTING } from '../../../shared/gen/open/moon/data';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { climbOf, heightAt, off, sides } from '../../open/plan';
import type { Climb } from '../../open/plan';
import { cut, flat, quad, taper } from '../../open/kit';
import { texQuad } from '../../shape/textured';
import { tone } from '../../seraph/mesh';
import { AMBER, CAP, COPING, GUARD, LAMP, PANEL, STEEL, STRUT } from './data';

const at = (w: Wall, s: number, y: number, d = 0): Vec3 => {
  const v = w.at + (w.up ? d : -d);
  return w.axis === 0 ? [v, y, s] : [s, y, v];
};
const outOf = (w: Wall): Vec3 => {
  const k = w.up ? 1 : -1;
  return w.axis === 0 ? [k, 0, 0] : [0, 0, k];
};

/** The guard on a run of edge: its panels, its coping, the light under it on both sides. */
const guard = (o: number[], w: Wall, y: number) => {
  const long = w.to - w.from;
  const n = Math.max(1, Math.round(long / PANEL.pitch));
  // Behind the panels' gaps, a dark core.
  const core = off(w, w.from, w.to, y, y + WALL_H - 0.05, -0.1, -WALL_T + 0.1);
  cut(o, ...core, STEEL, -1, 0);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => w.from + (long * k) / n);
    const g = PANEL.gap / 2;
    const p = off(w, a + g, b - g, y + 0.12, y + WALL_H - 0.16, 0, -WALL_T);
    cut(o, ...p, GUARD, -1, 0.04);
  }
  const cap = off(w, w.from, w.to, y + WALL_H, y + WALL_H + CAP.up, CAP.out, -WALL_T - CAP.out);
  cut(o, ...cap, COPING, -1, CAP.cut);
  const dir = outOf(w);
  for (const [d, s] of [
    [0.012, 1],
    [-WALL_T - 0.012, -1],
  ]) {
    const [y0, y1] = [y + WALL_H - 0.12, y + WALL_H - 0.03];
    quad(
      o,
      [at(w, w.from, y0, d), at(w, w.to, y0, d), at(w, w.to, y1, d), at(w, w.from, y1, d)],
      dir.map(v => v * s) as Vec3,
      LAMP,
      -2,
    );
  }
};

/** A raised pad's side, from its floor down to the ground or, on the site's edge, into the bowl. */
const side = (o: number[], w: Wall, y: number, ground: number, light: number) => {
  const foot = w.deep ? ground + 2 * FOOTING : ground;
  const n = outOf(w);
  const du: Vec3 = w.axis === 0 ? [0, 0, 1] : [1, 0, 0];
  texQuad(
    o,
    [at(w, w.from, foot), at(w, w.to, foot), at(w, w.to, y), at(w, w.from, y)],
    n,
    TEX.METAL,
    light - 0.3,
    du,
    [0, 1, 0],
  );
  const lip = off(w, w.from, w.to, y - 0.45, y - 0.05, 0, 0.14);
  cut(o, ...lip, AMBER, -1, 0.05);
  const long = w.to - w.from;
  const count = Math.max(1, Math.round(long / STRUT.pitch));
  for (let i = 0; long > 2 && i < count; i++) {
    const s = w.from + (long * (i + 0.5)) / count - STRUT.w / 2;
    const [a, b] = [
      off(w, s, s + STRUT.w, foot, y, 0, STRUT.out),
      off(w, s, s + STRUT.w, foot, y, 0, 0.1),
    ].map(([l, h]) => [l[0], l[2], h[0], h[2]]);
    taper(o, a, foot, b, y - 0.45, STEEL, -1, false);
  }
};

/** A bridge's side: the deck's edge, a girder under it, its braces. */
const span = (o: number[], w: Wall, y: number) => {
  cut(o, ...off(w, w.from - 1, w.to + 1, y - DECK, y, -0.5, 0.1), GUARD, -1, 0.05);
  cut(o, ...off(w, w.from - 1, w.to + 1, y - DECK - 1.7, y - DECK - 1.4, -0.45, 0), STEEL, -1, 0);
  const n = Math.max(2, Math.round((w.to - w.from) / 2.4));
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => w.from + ((w.to - w.from) * k) / n);
    const [lo, hi] = i % 2 ? [y - DECK, y - DECK - 1.4] : [y - DECK - 1.4, y - DECK];
    const t = 0.16;
    quad(
      o,
      [
        at(w, a, lo - t, -0.05),
        at(w, b, hi - t, -0.05),
        at(w, b, hi + t, -0.05),
        at(w, a, lo + t, -0.05),
      ],
      outOf(w),
      STEEL,
      -1,
    );
  }
  // Under it, seen from the bank.
  const [lo, hi] = off(w, w.from, w.to, y - DECK, y - DECK, 0, -6);
  flat(o, [lo[0], lo[2], hi[0], hi[2]], y - DECK, tone(STEEL, 0.5), -1);
};

/** The built edges into `o`. */
export const edges = (o: number[], open: OpenDef, light: (tint?: Vec3) => number) => {
  for (const w of open.walls) {
    if (w.slope || (!w.bridge && w.h === 0)) {
      continue;
    }
    const y = open.ground + w.h;
    if (w.bridge) {
      span(o, w, y);
    } else {
      side(o, w, y, open.ground, light(open.tints.deck));
    }
    guard(o, w, y);
  }
};

/** A block along the climb `c`, s0 to s1, across t0 to t1, from `down` to `up` over the slope (or its foot flat at `low`). */
const slope = (
  o: number[],
  c: Climb,
  [s0, s1]: number[],
  [t0, t1]: number[],
  [down, up]: number[],
  rgb: number[],
  layer: number,
  low?: number,
) => {
  const v = (s: number, t: number, d: number, foot = false): Vec3 => {
    const y = foot && low !== undefined ? low : heightAt(c, s) + d;
    return c.a === 0 ? [s, y, t] : [t, y, s];
  };
  quad(o, [v(s0, t0, up), v(s1, t0, up), v(s1, t1, up), v(s0, t1, up)], lean(c), rgb, layer);
  for (const [t, m] of [
    [t0, -1],
    [t1, 1],
  ]) {
    const out: Vec3 = c.a === 0 ? [0, 0, m] : [m, 0, 0];
    const p = [v(s0, t, up), v(s1, t, up), v(s1, t, down, true), v(s0, t, down, true)];
    quad(o, p, out, tone(rgb, 0.92), layer);
  }
  for (const [s, m] of [
    [s0, -1],
    [s1, 1],
  ]) {
    const out: Vec3 = c.a === 0 ? [m, 0, 0] : [0, 0, m];
    const p = [v(s, t0, up), v(s, t1, up), v(s, t1, down, true), v(s, t0, down, true)];
    quad(o, p, out, tone(rgb, 0.92), layer);
  }
};
/** The slope's normal. */
const lean = (c: Climb): Vec3 => {
  const k = (c.y1 - c.y0) / (c.s1 - c.s0);
  const l = Math.hypot(1, k);
  return c.a === 0 ? [-k / l, 1 / l, 0] : [0, 1 / l, -k / l];
};

/** The ramps into `o`: a slope of the pads' plates, treads painted across it, the guards along it. */
export const ramps = (o: number[], open: OpenDef, light: (tint?: Vec3) => number) => {
  for (const r of open.ramps) {
    const c = climbOf(open, r);
    const [t0, t1] = c.a === 0 ? [r.q[1], r.q[3]] : [r.q[0], r.q[2]];
    const p = (s: number, t: number, d = 0): Vec3 =>
      c.a === 0 ? [s, heightAt(c, s) + d, t] : [t, heightAt(c, s) + d, s];
    const n = lean(c);
    const along: Vec3 = c.a === 0 ? [1, 0, 0] : [0, 0, 1];
    const across: Vec3 = c.a === 0 ? [0, 0, 1] : [1, 0, 0];
    const top = [p(c.s0, t0), p(c.s1, t0), p(c.s1, t1), p(c.s0, t1)];
    texQuad(o, top, n, TEX.METAL, light(open.tints.deck), along, across);
    // Bars across it: a climb, told from the level from above.
    const count = Math.floor((c.s1 - c.s0) / 1.5);
    for (let i = 0; i < count; i++) {
      const s = c.s0 + ((c.s1 - c.s0) * (i + 0.5)) / count;
      const [a, b, u, v] = [s - 0.09, s + 0.09, t0 + 0.9, t1 - 0.9];
      quad(o, [p(a, u, 0.015), p(b, u, 0.015), p(b, v, 0.015), p(a, v, 0.015)], n, AMBER, -1);
    }
    // Its two flanks down to the ground.
    slope(o, c, [c.s0, c.s1], [t0, t1], [0, -0.01], STEEL, -1, open.ground - 0.05);
    for (const [s, up, from, to] of sides(open, c, r)) {
      const [lo, hi] = up ? [s - WALL_T, s] : [s, s + WALL_T];
      slope(o, c, [from, to], [lo, hi], [-0.05, WALL_H], GUARD, -1);
      slope(o, c, [from, to], [lo - CAP.out, hi + CAP.out], [WALL_H, WALL_H + CAP.up], COPING, -1);
      for (const [t, m] of [
        [lo - 0.012, -1],
        [hi + 0.012, 1],
      ]) {
        const q = [
          p(from, t, WALL_H - 0.12),
          p(to, t, WALL_H - 0.12),
          p(to, t, WALL_H - 0.03),
          p(from, t, WALL_H - 0.03),
        ];
        quad(o, q, across.map(v => v * m) as Vec3, LAMP, -2);
      }
    }
  }
};
