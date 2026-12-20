// The barge's bow ramp (docs/ASSAULT.md "The barges"), in its own frame: x across, y along it from
// the hinge, -z its outer face (forward, raised). An armoured plate with rounded edges, ribs across
// its outer face, cleats on its inner face (the walk, lowered), a side flange on each edge of the
// inner face deepest at the hinge, a rolled lip at the top and the hinge drum. draw.ts turns it
// about the hinge.
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { rod } from '../../shape/lathe';
import { section, skin, tube } from '../../shape/sweep';
import { PAINT, RAMP } from './data';
import { flat, slab } from './kit';

/** Where a winch cable takes the ramp on side `s`: the inner face's top corner. */
export const corner = (s: number): Vec3 => [
  s * (RAMP.half - 0.1),
  RAMP.long - 0.05,
  RAMP.thick / 2 + 0.03,
];

export const ramp = (o: number[], lod: Lod) => {
  const { half, long, thick } = RAMP;
  const steel = flat(PAINT.hull);
  // The plate, its every edge rounded.
  slab(o, [0, 0.02, 0], [0, long, 0], [1, 0, 0], half, thick / 2, steel, lod ? 16 : 10, 0.12, 0.04);
  // The ribs across the outer face (far, the plate alone).
  for (const y of lod ? RAMP.ribs : []) {
    slab(
      o,
      [-half + 0.1, y, -thick / 2],
      [half - 0.1, y, -thick / 2],
      [0, 1, 0],
      0.035,
      0.05,
      steel,
      lod ? 8 : 6,
      0.5,
      0.03,
    );
  }
  if (lod > 0) {
    // Two uprights over the ribs on the outer face; three on the inner, and a brace across them.
    for (const x of [-0.8, 0.8]) {
      slab(
        o,
        [x, 0.1, -thick / 2],
        [x, long - 0.1, -thick / 2],
        [1, 0, 0],
        0.04,
        0.035,
        steel,
        8,
        0.5,
        0.03,
      );
    }
    for (const x of [-1.15, 0, 1.15]) {
      slab(
        o,
        [x, 0.12, thick / 2],
        [x, long - 0.12, thick / 2],
        [1, 0, 0],
        0.05,
        0.04,
        steel,
        8,
        0.5,
        0.03,
      );
    }
    slab(
      o,
      [-half + 0.2, long * 0.62, thick / 2],
      [half - 0.2, long * 0.62, thick / 2],
      [0, 1, 0],
      0.055,
      0.045,
      steel,
      8,
      0.5,
      0.03,
    );
  }
  if (lod > 1) {
    for (let y = 0.18; y < long - 0.1; y += RAMP.cleat) {
      rod(
        o,
        1,
        [-half + 0.25, y, thick / 2],
        [half - 0.25, y, thick / 2],
        [0, 1, 0],
        [0.018, 0.016],
        PAINT.deck,
      );
    }
  }
  // The flanges: a fin up each edge of the inner face, deep at the hinge, shallow at the top.
  const n = lod ? 6 : 3;
  for (const s of [-1, 1]) {
    const mids: Vec3[] = [];
    for (let i = 0; i <= n; i++) {
      const h = RAMP.flange[0] + (RAMP.flange[1] - RAMP.flange[0]) * (i / n);
      mids.push([s * (half - 0.04), 0.03 + ((long - 0.06) * i) / n, thick / 2 + h / 2]);
    }
    const rings = mids.map((c, i) => {
      const h = RAMP.flange[0] + (RAMP.flange[1] - RAMP.flange[0]) * (i / n);
      return section(c, [1, 0, 0], [0, 0, 1], 0.028, h / 2, 8, 0.35);
    });
    skin(o, [[mids[0]], ...rings, [mids[n]]], steel);
  }
  // The rolled lip along the top.
  tube(
    o,
    [-half + 0.02, -half + 0.06, half - 0.06, half - 0.02].map((x): Vec3 => [x, long, 0]),
    i => [(i % 3 ? 1 : 0.6) * thick * 0.6, (i % 3 ? 1 : 0.6) * thick * 0.6],
    lod ? 8 : 5,
    () => PAINT.hull,
    [0, 0, 1],
  );
  // The hinge drum.
  rod(
    o,
    lod,
    [-half, 0, 0.02],
    [half, 0, 0.02],
    [0, 1, 0],
    RAMP.drum,
    PAINT.hull.map(v => v * 0.85),
  );
};
