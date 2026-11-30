// Seraphfall's halo (docs/SERAPH.md): the crest on the skull and the three arcs a runner reaches
// from it, in gold; and over them, nobody's, the great ring itself, tilted and broken, a piece of
// it falling.
import { cross } from '../brick';
import { GILT, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { GOLD, PALE_GOLD } from './constants';
import { along, blend, sm, TAU, tone, tube } from './mesh';
import { plate } from './plate';
import { slab } from './slab';
import type { Style } from './types';

const CREST: Style = {
  paint: (u, f, k) =>
    tone(blend(GOLD, PALE_GOLD, sm(f * 1.6 - 0.5)), (k % 2 ? 1 : 0.88) * (0.8 + 0.2 * sm(u * 6))),
  groove: 0.18,
  band: 1,
  arch: [2.6, 0],
  slant: 1.6,
  layer: GILT,
};

/** The crest: a fin of gold standing on the skull, its bands swept toward the crown. */
export const crest = (o: number[], p: Piece) => plate(o, p, CREST, 1, true);

/** An arc of the ring a runner walks: a bar of gold, round under. */
export const arc = (o: number[], p: Piece) =>
  slab(o, p, {
    rgb: GOLD,
    edge: PALE_GOLD,
    under: tone(GOLD, 0.6),
    keel: 0.5,
    mottle: 0.1,
    layer: GILT,
  });

/**
 * The great ring, drawn only: `r` round `c`, in the plane across `axis`, open over `gap` of its
 * turn, where its two ends are torn thin; the piece that broke off hangs below the gap.
 */
export const ring = (o: number[], c: Vec3, r: number, axis: Vec3, gap: number[]) => {
  const n = unit(axis);
  const u = unit(cross(n, [0, 0, 1]));
  const v = cross(n, u);
  const at = (a: number, k: Vec3 = c, tilt = 0): Vec3 =>
    along(along(along(k, u, r * Math.cos(a)), v, r * Math.sin(a)), n, tilt * Math.sin(a * 3));
  const piece = (a0: number, a1: number, k: Vec3, tilt: number) => {
    const m = Math.max(4, Math.round(((a1 - a0) / TAU) * 80));
    const path = Array.from({ length: m + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / m, k, tilt));
    const end = (i: number) => sm(Math.min(i, m - i) / 2.2) * 0.85 + 0.15;
    tube(
      o,
      path,
      i => [0.5 * end(i), 1.5 * end(i)],
      8,
      (_, i, a) => tone(blend(GOLD, PALE_GOLD, 0.5 + 0.5 * Math.cos(a * TAU)), i % 2 ? 1 : 0.9),
      n,
      false,
      GILT,
    );
  };
  piece(gap[1], gap[0] + TAU, c, 0);
  // The shard: a part of the missing turn, lower, turned out of the ring's plane.
  const mid = (gap[0] + gap[1]) / 2;
  piece(mid - 0.2, mid + 0.22, along(along(c, n, -5.5), u, 1.5), 1.4);
};
