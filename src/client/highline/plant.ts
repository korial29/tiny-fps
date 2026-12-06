// Highline's ledges as air-conditioning plant, drawn only: the steel-topped concrete boxes that
// stand off the towers' faces (map.ts ladder() and the platforms under the viaduct) are cased in
// off-white sheet metal (surface/casing.ts), a dark plinth at their foot, louvred intakes on the
// sides they show, fans flush in their lids and refrigerant pipes into the nearest wall. A tall one
// reads as a stack: louvred plant enclosures of about 2.2 m, the unit itself on top. The physics
// keeps the box (map.ts); everything here stands at most a few centimetres off it.
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { EPS, chamferOf } from './bevel';
import type { Tiers } from '../render/detail/tiers';
import { close } from '../render/detail/tiers';
import { DARK, bar, cube, drum, plate } from './parts';
import { ARCH } from './surface/ids';

/** A ledge dressed as plant: a box with a steel top over concrete sides, standing above the kill floor (not a tower). */
export const isPlant = (b: Brush, floor: number) =>
  b.top == TEX.STEEL && b.side == TEX.CONCRETE && !b.ghost && b.min[1] > floor;

/** The brushes with the plant's on its casing (ids.ts), the others as they are. */
export const encase = (brushes: Brush[], floor: number): Brush[] =>
  brushes.map(b => (isPlant(b, floor) ? { ...b, top: ARCH.LID, side: ARCH.CASING } : b));

/** A stacked unit's height, metres: a box taller than one and a half is drawn as several. */
const STACK = 2.2;
/** The louvre slats' pitch and how far each leans out at its foot, metres (as the roofs' units, roof.ts). */
const SLAT = 0.12;
const LEAN = 0.06;
/** A louvre panel's widest, its frame's width and how far the frame stands off the face, metres. */
const PANEL = 1.7;
const FRAME = 0.05;
const PROUD = 0.07;
/** How far a wall may stand from a face for the pipes to cross to it, metres. */
const REACH = 2.5;
/** The light of the casing's own trim, the plinth's and the pipes' lagging. */
const TRIM = 0.95;
const PLINTH = 0.35;
/** The light of a louvre's far stand-in against its slats': the backing shows between them. */
const FAR_SLATS = 0.8;
const LAGGING = 0.22;

/** A side of a box: its normal axis `a`, 1 for the max side, its plane `at`, the axis `o` along it. */
type Side = { a: 0 | 2; hi: number; at: number; o: 0 | 2 };

const sidesOf = (b: Brush): Side[] =>
  ([0, 2] as const).flatMap(a =>
    [0, 1].map(hi => ({ a, hi, at: (hi ? b.max : b.min)[a], o: (a == 0 ? 2 : 0) as 0 | 2 })),
  );

/** The point d off side f, s along it, y high. */
const at = (f: Side, s: number, y: number, d: number): Vec3 => {
  const v: Vec3 = [0, y, 0];
  v[f.a] = f.at + (f.hi ? d : -d);
  v[f.o] = s;
  return v;
};

/** The box standing from d0 to d1 off side f, s0 to s1 along it, y0 to y1 high. */
const slab = (f: Side, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) => {
  const [p, q] = [at(f, s0, y0, d0), at(f, s1, y1, d1)];
  return [
    [0, 1, 2].map(i => Math.min(p[i], q[i])) as Vec3,
    [0, 1, 2].map(i => Math.max(p[i], q[i])) as Vec3,
  ] as const;
};

/**
 * How far the nearest wall stands off side f of b: a brush of `all` at least as tall as b, facing
 * f across a gap of 0 to REACH and spanning its middle; Infinity for none.
 */
const wallOff = (b: Brush, f: Side, all: Brush[]) => {
  const mid = (b.min[f.o] + b.max[f.o]) / 2;
  let gap = Infinity;
  for (const o of all) {
    if (o === b || o.ghost || o.max[1] < b.max[1] || o.min[1] > b.min[1] + 1) {
      continue;
    }
    if (o.min[f.o] > mid - 0.5 || o.max[f.o] < mid + 0.5) {
      continue;
    }
    const g = f.hi ? o.min[f.a] - f.at : f.at - o.max[f.a];
    if (g > -EPS && g <= REACH) {
      gap = Math.min(gap, Math.max(0, g));
    }
  }
  return gap;
};

/**
 * A louvre on side f, s0 to s1 along it and y0 to y1 high: a dark backing panel, slats leaning out
 * over it every SLAT, and a frame of casing round it; slats of light `k`. The slats and the frame are
 * near detail (lod.ts): far off, one panel leaning as they do stands in for the slats.
 */
const louvre = (t: Tiers, f: Side, s0: number, s1: number, y0: number, y1: number, k: number) => {
  // Wound so the panel and the slats face out of the side, whichever side it is.
  const [a, b] = f.hi == (f.a == 0 ? 0 : 1) ? [s0, s1] : [s1, s0];
  // The backing lies flush on the casing: no shadow (Tiers.bare).
  plate(
    t.bare,
    at(f, b, y0, 0.005),
    at(f, a, y0, 0.005),
    at(f, a, y1, 0.005),
    at(f, b, y1, 0.005),
    0.45,
  );
  let low = y1 - 0.02;
  for (let y = y1 - 0.02; y - SLAT >= y0 - 1e-6; y -= SLAT) {
    plate(
      t.near,
      at(f, a, y, 0.01),
      at(f, b, y, 0.01),
      at(f, b, y - SLAT * 0.9, LEAN),
      at(f, a, y - SLAT * 0.9, LEAN),
      k,
      TEX.PAINT,
    );
    low = y - SLAT * 0.9;
  }
  // The slats' stand-in, a shade darker for the backing seen between them.
  plate(
    t.far,
    at(f, a, y1 - 0.02, 0.01),
    at(f, b, y1 - 0.02, 0.01),
    at(f, b, low, LEAN),
    at(f, a, low, LEAN),
    k * FAR_SLATS,
    TEX.PAINT,
  );
  for (const [p0, p1, q0, q1] of [
    [s0 - FRAME, s1 + FRAME, y0 - FRAME, y0],
    [s0 - FRAME, s1 + FRAME, y1, y1 + FRAME],
    [s0 - FRAME, s0, y0, y1],
    [s1, s1 + FRAME, y0, y1],
  ]) {
    cube(t.near, ...slab(f, p0, p1, q0, q1, 0, PROUD), TRIM, ARCH.CASING);
  }
};

/** Louvres across side f, s0 to s1 along it, y0 to y1 high: panels of PANEL or less, a stile between. */
const louvres = (t: Tiers, f: Side, s0: number, s1: number, y0: number, y1: number, k: number) => {
  const n = Math.max(1, Math.ceil((s1 - s0) / PANEL));
  const w = (s1 - s0 - (n - 1) * 3 * FRAME) / n;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * (w + 3 * FRAME);
    louvre(t, f, a, a + w, y0, y1, k);
  }
};

/** A fan flush in the lid at (x, z), radius r: a dark ring, the grille, a hub; far off, a plain grille of eight sides. */
const fan = (t: Tiers, x: number, z: number, r: number, top: number) => {
  drum(t.near, x, z, r + 0.07, top, top + 0.02, 16, DARK, ARCH.CASING);
  drum(t.near, x, z, r, top, top + 0.03, 16, 1, TEX.GRATE);
  drum(t.near, x, z, 0.14, top, top + 0.045, 10, PLINTH);
  drum(t.far, x, z, r + 0.07, top, top + 0.03, 8, 1, TEX.GRATE);
};

/** One ledge as plant: `all` the brushes round it, as drawn. */
const unit = (t: Tiers, b: Brush, all: Brush[]) => {
  const o = t.base;
  const { min, max } = b;
  const [bot, top] = [min[1], max[1]];
  const c = chamferOf(b);
  const n = Math.max(1, Math.round((top - bot) / STACK));
  const h = (top - bot) / n;
  const sides = sidesOf(b).map(f => ({ f, wall: wallOff(b, f, all) }));
  for (const { f, wall } of sides) {
    if (wall < EPS) {
      continue;
    }
    const [s0, s1] = [min[f.o] + c + 0.25, max[f.o] - c - 0.25];
    // The plinth, dark, round the foot.
    cube(t.bare, ...slab(f, min[f.o] + c, max[f.o] - c, bot, bot + 0.2, 0, 0.03), PLINTH);
    for (let k = 0; k < n; k++) {
      const [y0, y1] = [bot + k * h, bot + (k + 1) * h];
      if (k == n - 1) {
        // The unit: an intake band high on its side, plain casing under it.
        louvres(t, f, s0, s1, Math.max(y0 + 0.55, y1 - c - 1.45), y1 - c - 0.2, 1);
      } else {
        // An enclosure under the unit: louvred from its foot to its rail, darker slats.
        louvres(t, f, s0, s1, y0 + (k == 0 ? 0.35 : 0.2), y1 - 0.25, 0.8);
        // The rail the next one stands on.
        cube(o, ...slab(f, min[f.o] + c, max[f.o] - c, y1 - 0.08, y1 + 0.06, 0, 0.04), PLINTH);
      }
    }
  }
  // One fan in the middle of the lid, its dark ring kept 0.18 m inside the chamfered edge.
  const r = Math.min(0.75, Math.min(max[0] - min[0], max[2] - min[2]) / 2 - c - 0.25);
  fan(t, (min[0] + max[0]) / 2, (min[2] + max[2]) / 2, r, top);
  // Refrigerant pipes, lagged black, into the nearest wall: across the gap from the side facing
  // it, or along a side beside it into the wall it stands against.
  const near = sides.filter(s => s.wall < Infinity).sort((p, q) => p.wall - q.wall)[0];
  if (!near) {
    return;
  }
  const { f, wall } = near;
  const y = top - c - 0.5;
  if (wall >= EPS) {
    for (const [s, dy] of [
      [min[f.o] + 0.3 * (max[f.o] - min[f.o]), 0],
      [min[f.o] + 0.3 * (max[f.o] - min[f.o]) + 0.18, -0.1],
    ]) {
      bar(o, at(f, s, y + dy, -0.1), at(f, s, y + dy, wall + 0.1), 0.09, LAGGING);
    }
    return;
  }
  // Flush on a wall: the pipes come out of a side beside it, near the wall, and run to it.
  const g = sides.find(s => s.f.a != f.a && s.wall >= EPS);
  if (!g) {
    return;
  }
  const end = f.at;
  const from = f.hi ? end - 0.9 : end + 0.9;
  for (const [d, dy] of [
    [0.12, 0],
    [0.12, -0.16],
  ]) {
    const p0 = at(g.f, from, y + dy, -0.02);
    const p1 = at(g.f, from, y + dy, d);
    const p2 = at(g.f, end + (f.hi ? 0.15 : -0.15), y + dy, d);
    bar(o, p0, p1, 0.09, LAGGING);
    bar(o, p1, p2, 0.09, LAGGING);
  }
  // The condensate drain: a thin pale pipe down the same side, from the unit to the foot.
  const dx = f.hi ? end - 0.35 : end + 0.35;
  bar(o, at(g.f, dx, top - c - 0.3, 0.05), at(g.f, dx, bot, 0.05), 0.045, TRIM, [1, 0, 0]);
};

/** The plant of Highline's ledges among `map` (as drawn), their neighbours among `all`, into `t` (lod.ts): returns its base. */
export const plant = (map: Brush[], all: Brush[], floor: number, t: Tiers = close()): number[] => {
  for (const b of map) {
    if (isPlant(b, floor)) {
      unit(t, b, all);
    }
  }
  return t.base;
};
