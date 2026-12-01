// Seraphfall's halo (docs/SERAPH.md): the crest on the skull and the three arcs a runner reaches
// from it, in gold; and over them, nobody's, the great ring itself, tilted and broken, a piece of
// it falling.
import { cross } from '../brick';
import { GILT, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { GOLD, PALE_GOLD } from './constants';
import { along, blend, frames, grid, noise, rnd, sm, TAU, tone, tube } from './mesh';
import { plate } from './plate';
import { slab } from './slab';
import type { Style, Vert } from './types';

const CREST: Style = {
  paint: (u, f, k) =>
    tone(blend(GOLD, PALE_GOLD, sm(f * 1.6 - 0.5)), (k % 2 ? 1 : 0.96) * (0.84 + 0.16 * sm(u * 6))),
  groove: 0.1,
  band: 2,
  arch: [2.6, 0],
  end: [1, 1],
  flute: 0.2,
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

/** The ring's gold seen from under it, where Hell's red would turn it orange: paler, greyer. */
const UNDER = [0.62, 0.55, 0.42];
/** The glow of the ring's inner face and of its broken ends: unlit, soft (layer -2). */
const GLOW = [0.95, 0.74, 0.4];

/**
 * The great ring, drawn only: `r` round `c`, in the plane across `axis`, open over `gap` of its
 * turn. A round bar of gold, its inner face glowing; its two ends broken clean, a jagged rim round a
 * glowing face; the piece that broke off hangs below the gap.
 */
export const ring = (o: number[], c: Vec3, r: number, axis: Vec3, gap: number[]) => {
  const n = unit(axis);
  const u = unit(cross(n, [0, 0, 1]));
  const v = cross(n, u);
  const at = (a: number, k: Vec3 = c, tilt = 0): Vec3 =>
    along(along(along(k, u, r * Math.cos(a)), v, r * Math.sin(a)), n, tilt * Math.sin(a * 3));
  const [ra, rb] = [0.8, 0.95];
  const sides = 12;
  const gold = (q: Vec3, a: number) => {
    const up = Math.cos(a * TAU);
    const col = blend(GOLD, PALE_GOLD, 0.3 + 0.35 * up);
    return tone(blend(col, UNDER, 0.7 * Math.max(0, -up)), 0.9 + 0.2 * noise(q, 0.7));
  };
  const piece = (a0: number, a1: number, k: Vec3, tilt: number, seed: number) => {
    const m = Math.max(4, Math.round(((a1 - a0) / TAU) * 72));
    const path = Array.from({ length: m + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / m, k, tilt));
    tube(
      o,
      path,
      () => [ra, rb],
      sides,
      (q, _, a) => gold(q, a),
      n,
      false,
      GILT,
    );
    const fr = frames(path, n);
    // The inner face's glow: a band a little proud of the bar, facing the ring's middle.
    grid(
      o,
      m,
      1,
      (i, j): Vert => {
        const [, a, b] = fr[i];
        const q = along(along(path[i], b, -rb - 0.02), a, (j - 0.5) * 0.7);
        return [q, [-b[0], -b[1], -b[2]], GLOW];
      },
      -2,
    );
    // Each end broken: teeth of gold out of the bar, then the face of the break, glowing.
    for (const e of [0, m]) {
      const [d0, a, b] = fr[e];
      const d = tone(d0, e ? 1 : -1) as Vec3;
      const tooth = (j: number) => 0.15 + 0.7 * ((j % 2) * 0.7 + 0.3 * rnd(j + seed, e));
      const rim = (j: number, k: number): Vec3 => {
        const w = ((j % sides) / sides) * TAU;
        return along(
          along(along(path[e], a, ra * k * Math.cos(w)), b, rb * k * Math.sin(w)),
          d,
          tooth(j % sides) * k,
        );
      };
      grid(
        o,
        1,
        sides,
        (i, j): Vert => {
          const w = ((j % sides) / sides) * TAU;
          const p = i ? rim(j, 1) : along(along(path[e], a, ra * Math.cos(w)), b, rb * Math.sin(w));
          return [
            p,
            unit(along(along([0, 0, 0], a, Math.cos(w)), b, Math.sin(w))),
            gold(p, j / sides),
          ];
        },
        GILT,
      );
      grid(
        o,
        1,
        sides,
        (i, j): Vert => {
          const q = i ? along(path[e], d, 0.25) : rim(j, 1);
          return [q, d, tone(GLOW, i ? 1 : 0.8)];
        },
        -2,
      );
    }
  };
  piece(gap[1], gap[0] + TAU, c, 0, 1);
  // The shard: a part of the missing turn, lower, turned out of the ring's plane.
  const mid = (gap[0] + gap[1]) / 2;
  piece(mid - 0.2, mid + 0.22, along(along(c, n, -5.5), u, 1.5), 1.4, 2);
};
