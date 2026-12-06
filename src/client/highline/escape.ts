// The towers' outer faces, those that look out of the map with nothing beside them, drawn only: a
// fire escape (grated landings, railings, flights between them) and a service duct on brackets, both
// standing off past the fins. Their tops stay far under the roof's edge, a fall away, so neither is
// mistaken for a way on.
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import type { Vec3 } from '../mesh';
import {
  BRIGHT,
  DEEP,
  DUCT_ASIDE,
  DUCT_DEEP,
  DUCT_FACE,
  DUCT_HALF,
  DUCT_HEAD,
  DUCT_PITCH,
  ESCAPE_FACE,
  LOWEST,
  OUTER,
  RAILS,
  RISE,
  STAND,
  STEPS,
  UNDER,
  WIDE,
} from './data';
import type { Face } from './facade';
import { crownOf, facesOf, isTower, point as at } from './facade';
import type { Tiers } from '../render/detail/tiers';
import { close } from '../render/detail/tiers';
import type { Out } from './parts';
import { bar, cube, plate } from './parts';

/** The axis box between two points. */
const box = (out: Out, p: Vec3, q: Vec3, light?: number, tex?: number) =>
  cube(
    out,
    [0, 1, 2].map(i => Math.min(p[i], q[i])) as Vec3,
    [0, 1, 2].map(i => Math.max(p[i], q[i])) as Vec3,
    light,
    tex,
  );

/** Whether face f of b sees no brush of `all` within OUTER out from it, over its length. */
const outer = (b: Brush, f: Face, all: Brush[]) =>
  !all.some(
    x =>
      x !== b &&
      !x.ghost &&
      x.max[1] > LOWEST &&
      x.min[f.o] < b.max[f.o] &&
      x.max[f.o] > b.min[f.o] &&
      (f.hi
        ? x.max[f.a] > f.at && x.min[f.a] < f.at + OUTER
        : x.min[f.a] < f.at && x.max[f.a] > f.at - OUTER),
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
    for (const h of RAILS) {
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
    for (let i = 1; i < STEPS; i++) {
      const [sa, ya] = [from + ((to - from) * i) / STEPS, y + (RISE * i) / STEPS];
      const sb = sa + (to - from) / STEPS / 2;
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
  const h = DUCT_HALF;
  box(out, at(f, s - h, y0, STAND), at(f, s + h, y1, STAND + DUCT_DEEP), BRIGHT, TEX.STEEL);
  for (let y = y0 + 2; y < y1 - 1; y += DUCT_PITCH) {
    box(out, at(f, s - 0.46, y, STAND - 0.03), at(f, s + 0.46, y + 0.15, STAND + 0.66), 0.6);
    bar(out, at(f, s, y + 0.07, 0), at(f, s, y + 0.07, STAND), 0.1);
  }
  // Its head turns into the wall.
  box(out, at(f, s - h, y1 - DUCT_HEAD, 0), at(f, s + h, y1, STAND), BRIGHT, TEX.STEEL);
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
      if (len < ESCAPE_FACE || !outer(b, f, all)) {
        continue;
      }
      const mid = (b.min[f.o] + b.max[f.o]) / 2;
      const y1 = LOWEST + 2 + Math.floor((top - LOWEST - 2) / RISE) * RISE;
      escape(t, f, mid, LOWEST + 2, y1);
      if (len >= DUCT_FACE) {
        duct(out, f, mid + WIDE / 2 + DUCT_ASIDE, LOWEST, top);
      }
    }
  }
  return out;
};
