// Seraphfall's sword (docs/SERAPH.md): the guard a runner crosses the centre line on, the blade up
// from it into the sternum, and under the guard the grip and the pommel, which nobody reaches.
import { GILT, SHINE } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { GOLD, GRIP, IRON, PALE_GOLD, STEEL } from './constants';
import { ball, blend, put, tone, tube } from './mesh';
import { slab } from './slab';

/** How far past the box each edge of the blade stands, along the guard: the faces across are the box's. */
const EDGE = 1.3;

/** The guard: a bar of dark iron edged with gold, deep under at the middle, a finial under each end. */
export const guard = (o: number[], p: Piece) => {
  slab(o, p, {
    rgb: tone(IRON, 1.5),
    edge: GOLD,
    under: IRON,
    keel: 1.8,
    mottle: 0.35,
    grain: 0.8,
  });
  const x = (p.min[0] + p.max[0]) / 2;
  for (const z of [p.min[2] + 0.4, p.max[2] - 0.4]) {
    ball(o, [x, p.min[1] - 1.1, z], [1.3, 1.3, 1.3], 6, () => GOLD, undefined, GILT);
  }
};

/**
 * A length of the blade over the box of `p`. Over the guard: six flat faces, the two across x the
 * box's, an edge past each side along z; sharp on purpose. Under the guard: the grip, bound in
 * turns of hide, and the pommel.
 */
export const blade = (o: number[], p: Piece, over: boolean) => {
  const { min: lo, max: hi } = p;
  const [cx, cz] = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2];
  if (!over) {
    const top = hi[1];
    const path = Array.from({ length: 23 }, (_, i): Vec3 => [cx, top - 0.5 * i, cz]);
    tube(
      o,
      path,
      i => [i % 2 ? 1 : 0.86],
      10,
      (_, i) => tone(GRIP, i % 2 ? 1.3 : 0.8),
      [1, 0, 0],
    );
    ball(o, [cx, top - 0.3, cz], [1.5, 0.5, 1.5], 6, () => GOLD, undefined, GILT);
    ball(
      o,
      [cx, top - 13, cz],
      [2.3, 1.7, 2.3],
      8,
      (_, m) => blend(GOLD, PALE_GOLD, m[1]),
      undefined,
      GILT,
    );
    return;
  }
  const ring: number[][] = [
    [lo[0], lo[2]],
    [lo[0], hi[2]],
    [cx, hi[2] + EDGE],
    [hi[0], hi[2]],
    [hi[0], lo[2]],
    [cx, lo[2] - EDGE],
  ];
  // Into the sternum over it, so that no end shows.
  const [y0, y1] = [lo[1], hi[1] + 0.6];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 6];
    const n: Vec3 = [b[1] - a[1], 0, a[0] - b[0]];
    const l = Math.hypot(...n);
    const m: Vec3 = [n[0] / l, 0, n[2] / l];
    // The flats are paler than the bevels: the blade reads from afar.
    const c = (y: number) => tone(STEEL, (i % 3 ? 0.75 : 1) * (y > y0 ? 1 : 0.8));
    const at = (q: number[], y: number): Vec3 => [q[0], y, q[1]];
    for (const [q, y] of [
      [a, y0],
      [b, y0],
      [b, y1],
      [a, y0],
      [b, y1],
      [a, y1],
    ] as [number[], number][]) {
      put(o, [at(q, y), m, c(y)], SHINE);
    }
  });
};
