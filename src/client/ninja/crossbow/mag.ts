// The crossbow's magazine: a yellow battery strapped in blue, hung under the fore stock.
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { quad, vertex } from '../../shape/emit';
import { BLUE, CASE, CELLS, DARK, MARKS, YELLOW } from './data';
import { at, forged, matt, outline, solidOf } from './kit';

const INKS = [forged(DARK), matt(BLUE), matt(YELLOW)];

export const battery = (out: number[], lod: Lod) => {
  const [a, lo, hi, c] = CASE;
  const ring = (f: number, less = 0) =>
    outline(a - less, (hi - lo) / 2 - less, lod ? c : 0).map(([x, y]) =>
      at(x, (lo + hi) / 2 + y, f),
    );
  const z = CELLS.length - 1;
  CELLS.forEach(([from, to, ink], i) => {
    // Far, its dark ends are left to the blue straps; nearer, they are bevelled.
    if (!lod && (!i || i == z)) {
      return;
    }
    const rings = !i
      ? [ring(from, c / 2), ring(from + c / 2), ring(to)]
      : i == z
        ? [ring(from), ring(to - c / 2), ring(to, c / 2)]
        : [ring(from), ring(to)];
    solidOf(out, rings, INKS[ink], lod ? !i || i == z : ink == 1);
  });
  for (const s of lod > 1 ? [-1, 1] : []) {
    for (const [f0, f1, y0, y1] of MARKS) {
      const x = s * (a + 0.0003);
      const n: Vec3 = [s, 0, 0];
      const q = [at(x, y0, f0), at(x, y0, f1), at(x, y1, f1), at(x, y1, f0)];
      quad(
        q,
        () => n,
        i => vertex(out, q[i], n, DARK, -1),
      );
    }
  }
};
