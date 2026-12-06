// The towers' outer faces, those that look out of the map with nothing beside them, drawn only: a
// fire escape (grated landings, railings, flights between them) and a service duct on brackets, both
// standing off past the fins. Their tops stay far under the roof's edge, a fall away, so neither is
// mistaken for a way on.
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import type { Vec3 } from '../mesh';
import type { Face } from './facade';
import { LOWEST, crownOf, facesOf, isTower } from './facade';
import type { Tiers } from '../render/detail/tiers';
import { close } from '../render/detail/tiers';
import type { Out } from './parts';
import { BRIGHT, bar, cube, plate } from './parts';

/** How far out a face must see nothing to count as outer, metres. */
const CLEAR = 8;
/** How far under a roof's top the escape and the duct stop, metres. */
export const UNDER = 8;
/** A fire escape: its width along the face, its landings' depth and where they start off the face, a storey. */
const WIDE = 5;
const DEEP = 1.3;
const STAND = 0.38;
const RISE = 3.5;

/** The point d off face f, at s along it and y high. */
const at = (f: Face, s: number, y: number, d: number): Vec3 => {
  const v: Vec3 = [0, y, 0];
  v[f.a] = f.at + (f.hi ? d : -d);
  v[f.o] = s;
  return v;
};

/** The axis box between two points. */
const box = (out: Out, p: Vec3, q: Vec3, light?: number, tex?: number) =>
  cube(
    out,
    [0, 1, 2].map(i => Math.min(p[i], q[i])) as Vec3,
    [0, 1, 2].map(i => Math.max(p[i], q[i])) as Vec3,
    light,
    tex,
  );

/** Whether face f of b sees no brush of `all` within CLEAR out from it, over its length. */
const outer = (b: Brush, f: Face, all: Brush[]) =>
  !all.some(
    x =>
      x !== b &&
      !x.ghost &&
      x.max[1] > LOWEST &&
      x.min[f.o] < b.max[f.o] &&
      x.max[f.o] > b.min[f.o] &&
      (f.hi
        ? x.max[f.a] > f.at && x.min[f.a] < f.at + CLEAR
        : x.min[f.a] < f.at && x.max[f.a] > f.at - CLEAR),
  );

/**
 * A fire escape on face f centred at s, from y0 up to y1: a landing a storey, a flight between each
 * two, alternating. The brackets and railings are near detail (lod.ts), under a pixel thick from
 * further off; the landings and flights are drawn at every distance.
 */
const escape = (t: Tiers, f: Face, s: number, y0: number, y1: number) => {
  const out = t.near;
  const [l0, l1] = [s - WIDE / 2, s + WIDE / 2];
  const [d0, d1] = [STAND, STAND + DEEP];
  let k = 0;
  for (let y = y0; y <= y1 + 1e-6; y += RISE, k++) {
    // The grate's holes are its texture's: its shadow would be a solid slab (Tiers.bare).
    box(t.bare, at(f, l0, y - 0.06, d0), at(f, l1, y, d1), 0.9, TEX.GRATE);
    // Brackets back to the wall, the railing round the outer edge and the ends.
    for (const e of [l0 + 0.2, l1 - 0.2]) {
      bar(out, at(f, e, y - 0.03, 0), at(f, e, y - 0.03, d1), 0.08);
      bar(out, at(f, e, y - 0.9, 0), at(f, e, y - 0.06, d1 - 0.1), 0.06);
    }
    for (const h of [0.5, 1.05]) {
      bar(out, at(f, l0, y + h, d1), at(f, l1, y + h, d1), 0.045);
      for (const e of [l0, l1]) {
        bar(out, at(f, e, y + h, d0), at(f, e, y + h, d1), 0.045);
      }
    }
    for (const e of [l0, s, l1]) {
      bar(out, at(f, e, y, d1), at(f, e, y + 1.05, d1), 0.05);
    }
    if (y + RISE > y1 + 1e-6) {
      break;
    }
    // The flight up to the next landing, across the face, in the outer half of the landing.
    const [from, to] = k % 2 ? [l1 - 0.4, l0 + 0.4] : [l0 + 0.4, l1 - 0.4];
    const [m0, m1] = [d0 + DEEP / 2, d1 - 0.05];
    for (const d of [m0, m1]) {
      bar(t.bare, at(f, from, y, d), at(f, to, y + RISE, d), 0.06);
    }
    const steps = 11;
    for (let i = 1; i < steps; i++) {
      const [sa, ya] = [from + ((to - from) * i) / steps, y + (RISE * i) / steps];
      const sb = sa + (to - from) / steps / 2;
      plate(
        t.bare,
        at(f, sa, ya, m0),
        at(f, sb, ya, m0),
        at(f, sb, ya, m1),
        at(f, sa, ya, m1),
        0.6,
        TEX.GRATE,
      );
    }
    bar(out, at(f, from, y + 1, m1), at(f, to, y + RISE + 1, m1), 0.04);
  }
};

/** A service duct on face f at s, from y0 to y1, stood off on brackets every storey. */
const duct = (out: Out, f: Face, s: number, y0: number, y1: number) => {
  box(out, at(f, s - 0.4, y0, STAND), at(f, s + 0.4, y1, STAND + 0.6), BRIGHT, TEX.STEEL);
  for (let y = y0 + 2; y < y1 - 1; y += 4) {
    box(out, at(f, s - 0.46, y, STAND - 0.03), at(f, s + 0.46, y + 0.15, STAND + 0.66), 0.6);
    bar(out, at(f, s, y + 0.07, 0), at(f, s, y + 0.07, STAND), 0.1);
  }
  // Its head turns into the wall.
  box(out, at(f, s - 0.4, y1 - 0.8, 0), at(f, s + 0.4, y1, STAND), BRIGHT, TEX.STEEL);
};

/** The fire escapes and ducts of the towers among `brushes`, their neighbours among `all`. */
export const escapes = (
  brushes: Brush[],
  all: Brush[],
  floor: number,
  t: Tiers = close(),
): number[] => {
  const out = t.base;
  for (const b of brushes) {
    if (!isTower(b, floor)) {
      continue;
    }
    const top = Math.min(crownOf(b), b.max[1] - UNDER);
    for (const f of facesOf(b)) {
      const len = b.max[f.o] - b.min[f.o];
      if (len < 12 || !outer(b, f, all)) {
        continue;
      }
      const mid = (b.min[f.o] + b.max[f.o]) / 2;
      const y1 = LOWEST + 2 + Math.floor((top - LOWEST - 2) / RISE) * RISE;
      escape(t, f, mid, LOWEST + 2, y1);
      if (len >= 20) {
        duct(out, f, mid + WIDE / 2 + 2.5, LOWEST, top);
      }
    }
  }
  return out;
};
