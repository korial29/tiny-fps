// The edges of the sanctuary's floor, drawn: the walls down to the lava with their buttresses and
// cornice, the parapets with their blind lancets and coping, the posts that bear a cap or a flame,
// the bridges' arches; the ramps with their parapets along the slope.
import type { OpenDef, Wall } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { WALL_H, WALL_T } from '../../../shared/gen/open/data';
import { DECK } from '../../../shared/gen/open/seraph/data';
import type { Vec3 } from '../../mesh';
import { climbOf, heightAt, off, sides } from '../../open/plan';
import type { Climb } from '../../open/plan';
import { blend } from '../../shape/vec';
import { BLOCKY, IRONY, STONY } from '../matter';
import { noise, rnd, tone } from '../mesh';
import {
  ARCH,
  BUTTRESS,
  CAP,
  COPING,
  CORNICE,
  DROP,
  FLAGS,
  FLAME,
  IRON,
  JOINT,
  LANCET,
  LICK,
  PARAPET,
  POST,
  SHADE,
  WALL,
} from './data';
import { flagLayer, flagTone } from './floor';
import { cut, lancet, panel, quad, taper } from '../../open/kit';

/** The way out of a wall and the way along it. */
const ways = (w: Wall): { n: Vec3; u: Vec3 } => {
  const k = w.up ? 1 : -1;
  return w.axis === 0 ? { n: [k, 0, 0], u: [0, 0, 1] } : { n: [0, 0, k], u: [1, 0, 0] };
};
const at = (w: Wall, s: number, y: number, d = 0): Vec3 => {
  const v = w.at + (w.up ? d : -d);
  return w.axis === 0 ? [v, y, s] : [s, y, v];
};
/** The stone's mottle at `p`. */
const worn = (rgb: number[], p: Vec3, k = 1) => tone(rgb, k * (0.86 + 0.28 * noise(p, 0.21)));

/** The face from the floor's edge down to the lava, hotter toward it, its buttresses and its cornice. */
const drop = (o: number[], w: Wall, y: number) => {
  const { n } = ways(w);
  const rgb = (i: number, p: Vec3) =>
    blend(worn(WALL, p, DROP[i][1]), LICK, DROP[i][2] * (0.7 + 0.3 * noise(p, 0.4)));
  const cols = Math.max(1, Math.round((w.to - w.from) / 12));
  for (let c = 0; c < cols; c++) {
    const [s0, s1] = [c, c + 1].map(k => w.from + ((w.to - w.from) * k) / cols);
    for (let i = 0; i + 1 < DROP.length; i++) {
      const p = [
        at(w, s0, y + DROP[i][0]),
        at(w, s1, y + DROP[i][0]),
        at(w, s1, y + DROP[i + 1][0]),
        at(w, s0, y + DROP[i + 1][0]),
      ];
      quad(o, p, n, [rgb(i, p[0]), rgb(i, p[1]), rgb(i + 1, p[2]), rgb(i + 1, p[3])], STONY);
    }
  }
  const [lo, hi] = off(w, w.from, w.to, y + CORNICE.from, y + CORNICE.to, 0, CORNICE.out);
  cut(o, lo, hi, tone(COPING, 0.8), BLOCKY, 0.1);
  const count = Math.floor((w.to - w.from - 2 * BUTTRESS.w) / BUTTRESS.pitch) + 1;
  for (let i = 0; w.to - w.from > 4 && i < count; i++) {
    const s = w.from + ((w.to - w.from) * (i + 0.5)) / count - BUTTRESS.w / 2;
    const foot = y + DROP.at(-1)![0];
    const b = off(w, s, s + BUTTRESS.w, foot, y + BUTTRESS.head[1], 0, BUTTRESS.out);
    const t = off(w, s, s + BUTTRESS.w, y, y, 0, 0.02);
    const [a, c] = [b, t].map(([l, h]) => [l[0], l[2], h[0], h[2]]);
    taper(o, a, foot, a, b[1][1], worn(WALL, b[0], 0.9), STONY, false);
    taper(o, a, b[1][1], c, y + BUTTRESS.head[0], worn(COPING, b[1], 0.75), BLOCKY, false);
  }
};

/** A bridge's edge: its deck's side in iron, the arch that carries it, in stone. */
const span = (o: number[], w: Wall, y: number) => {
  const { n } = ways(w);
  const [lo, hi] = off(w, w.from, w.to, y - DECK, y, -0.4, 0.12);
  cut(o, lo, hi, IRON, IRONY, 0.05);
  const long = w.to - w.from;
  const under = (i: number) => {
    const t = Math.abs((2 * i) / ARCH.steps - 1);
    return ARCH.crown + (ARCH.foot - ARCH.crown) * (1 - Math.sqrt(Math.max(0, 1 - t ** 2.2)));
  };
  for (let i = 0; i < ARCH.steps; i++) {
    const [s0, s1] = [i, i + 1].map(k => w.from + (long * k) / ARCH.steps);
    const [d0, d1] = [under(i), under(i + 1)];
    const face = [
      at(w, s0, y - DECK),
      at(w, s1, y - DECK),
      at(w, s1, y - DECK - d1 + 0.4),
      at(w, s0, y - DECK - d0 + 0.4),
    ];
    quad(
      o,
      face,
      n,
      face.map(p => worn(WALL, p, 0.9)),
      STONY,
    );
    // Under it, two metres in: the vault's edge, lit by the lava.
    const vault = [
      face[3],
      face[2],
      at(w, s1, y - DECK - d1 + 0.4, -2),
      at(w, s0, y - DECK - d0 + 0.4, -2),
    ];
    quad(o, vault, [0, -1, 0], blend(tone(WALL, 0.6), LICK, 0.35), BLOCKY);
  }
};

/** The posts of a parapet: a pier with a pointed cap, or a bowl of fire. */
const posts = (o: number[], w: Wall, y: number) => {
  const long = w.to - w.from;
  if (long < POST.least) {
    return;
  }
  const n = Math.max(1, Math.round(long / POST.pitch));
  for (let i = 0; i < n; i++) {
    const s = w.from + (long * (i + 0.5)) / n;
    const c = at(w, s, y, -WALL_T / 2);
    const h = POST.half;
    const sq = (r: number) => [c[0] - r, c[2] - r, c[0] + r, c[2] + r];
    taper(o, sq(h), y, sq(h), y + POST.high, worn(COPING, c, 0.85), BLOCKY, false);
    if (n > 1 && i % 2 ? false : rnd(Math.round(s + w.at * 3), 5) < 0.75) {
      const [iron, top] = [tone(IRON, 0.9), y + POST.high];
      taper(o, sq(h * 0.6), top, sq(h * 1.25), top + 0.32, iron, IRONY);
      taper(o, sq(h * 0.95), top + 0.3, sq(0.1), top + 1, FLAME[0], -2);
      taper(o, sq(h * 0.5), top + 0.32, sq(0.05), top + 0.72, FLAME[1], -2);
    } else {
      taper(o, sq(h + 0.1), y + POST.high, sq(h + 0.1), y + POST.high + 0.14, COPING, BLOCKY);
      taper(o, sq(h), y + POST.high + 0.14, sq(0), y + POST.high + POST.cap, COPING, BLOCKY);
    }
  }
};

/** The parapet of a run of edge: its wall, its blind lancets on the floor's side, its coping. */
const parapet = (o: number[], w: Wall, y: number) => {
  const { n, u } = ways(w);
  const [lo, hi] = off(w, w.from, w.to, y, y + WALL_H, 0, -WALL_T);
  taper(
    o,
    [lo[0], lo[2], hi[0], hi[2]],
    y,
    [lo[0], lo[2], hi[0], hi[2]],
    hi[1],
    worn(PARAPET, lo),
    STONY,
    false,
  );
  const cap = off(w, w.from, w.to, y + WALL_H, y + WALL_H + CAP.up, CAP.out, -WALL_T - CAP.out);
  cut(o, ...cap, COPING, BLOCKY, CAP.cut);
  const long = w.to - w.from;
  const count = Math.floor(long / LANCET.pitch);
  const shape = lancet(LANCET.w, LANCET.foot, LANCET.spring, LANCET.point);
  const inward: Vec3 = [-n[0], 0, -n[2]];
  for (let i = 0; i < count; i++) {
    const s = w.from + (long * (i + 0.5)) / count;
    panel(o, at(w, s, y, -WALL_T - 0.012), u, inward, shape, SHADE, BLOCKY);
  }
  posts(o, w, y);
};

/** The edges into `o`. */
export const edges = (o: number[], open: OpenDef) => {
  for (const w of open.walls) {
    if (w.slope) {
      continue;
    }
    const y = open.ground + w.h;
    if (w.bridge) {
      span(o, w, y);
    } else if (w.deep) {
      drop(o, w, y);
    } else {
      // A choir's side over the floor beside it.
      const { n } = ways(w);
      const p = [
        at(w, w.from, y),
        at(w, w.to, y),
        at(w, w.to, open.ground),
        at(w, w.from, open.ground),
      ];
      quad(o, p, n, [WALL, WALL, tone(WALL, 0.75), tone(WALL, 0.75)], STONY);
    }
    parapet(o, w, y);
  }
};

/** A slab along the climb `c`, s0 to s1, across t0 to t1, from `down` to `up` over the slope (or its foot flat at `low`). */
const slope = (
  o: number[],
  c: Climb,
  [s0, s1]: number[],
  [t0, t1]: number[],
  [down, up]: number[],
  rgb: number[],
  [top, side]: number[],
  low?: number,
) => {
  const v = (s: number, t: number, d: number, foot = false): Vec3 => {
    const y = foot && low !== undefined ? low : heightAt(c, s) + d;
    return c.a === 0 ? [s, y, t] : [t, y, s];
  };
  const k = (c.y1 - c.y0) / (c.s1 - c.s0);
  const l = Math.hypot(1, k);
  const n: Vec3 = c.a === 0 ? [-k / l, 1 / l, 0] : [0, 1 / l, -k / l];
  quad(o, [v(s0, t0, up), v(s1, t0, up), v(s1, t1, up), v(s0, t1, up)], n, rgb, top);
  for (const [t, m] of [
    [t0, -1],
    [t1, 1],
  ]) {
    const out: Vec3 = c.a === 0 ? [0, 0, m] : [m, 0, 0];
    quad(
      o,
      [v(s0, t, up), v(s1, t, up), v(s1, t, down, true), v(s0, t, down, true)],
      out,
      tone(rgb, 0.9),
      side,
    );
  }
  for (const [s, m] of [
    [s0, -1],
    [s1, 1],
  ]) {
    const out: Vec3 = c.a === 0 ? [m, 0, 0] : [0, 0, m];
    quad(
      o,
      [v(s, t0, up), v(s, t1, up), v(s, t1, down, true), v(s, t0, down, true)],
      out,
      tone(rgb, 0.9),
      side,
    );
  }
};

/** The ramps into `o`: a slope of flags, the parapets along it. */
export const ramps = (o: number[], open: OpenDef) => {
  const { tints, ground } = open;
  const { long, wide, joint } = FLAGS[SURF.DECK];
  for (const r of open.ramps) {
    const c = climbOf(open, r);
    const [t0, t1] = c.a === 0 ? [r.q[1], r.q[3]] : [r.q[0], r.q[2]];
    // Its bed, the joints' colour, then the flags a hair over it, a course up the slope at a time.
    slope(
      o,
      c,
      [c.s0, c.s1],
      [t0, t1],
      [0, 0],
      tone(tints.deck, joint),
      [BLOCKY, STONY],
      ground - 0.03,
    );
    for (let j = 0; j * wide < c.s1 - c.s0; j++) {
      const a = c.s0 + j * wide + JOINT;
      const b = Math.min(c.s1, c.s0 + (j + 1) * wide);
      const shift = long * rnd(j, 77);
      for (let i = -1; t0 + i * long + shift < t1; i++) {
        const [u, v] = [
          Math.max(t0, t0 + i * long + shift + JOINT),
          Math.min(t1, t0 + (i + 1) * long + shift),
        ];
        if (v - u > 0.05) {
          const p: Vec3 = [c.a === 0 ? a : u, ground, c.a === 0 ? u : a];
          const rgb = tone(tints.deck, flagTone(SURF.DECK, i, j, p));
          const y = (s: number) => heightAt(c, s) + 0.012;
          const q = [
            [a, u],
            [b, u],
            [b, v],
            [a, v],
          ].map(([s, t]): Vec3 => (c.a === 0 ? [s, y(s), t] : [t, y(s), s]));
          const k = (c.y1 - c.y0) / (c.s1 - c.s0);
          const l = Math.hypot(1, k);
          quad(
            o,
            q,
            c.a === 0 ? [-k / l, 1 / l, 0] : [0, 1 / l, -k / l],
            rgb,
            flagLayer(SURF.DECK, i, j),
          );
        }
      }
    }
    for (const [s, up, from, to] of sides(open, c, r)) {
      const [lo, hi] = up ? [s - WALL_T, s] : [s, s + WALL_T];
      const both = [STONY, STONY];
      slope(o, c, [from, to], [lo, hi], [-0.1, WALL_H], PARAPET, both);
      const cap = [lo - CAP.out, hi + CAP.out];
      slope(o, c, [from, to], cap, [WALL_H, WALL_H + CAP.up], COPING, [BLOCKY, BLOCKY]);
    }
  }
};
