// A generated Landfall's ruins on a forest seed (shared/gen/beach/forest/, WorldDef.cove.ruins):
// the pyramid's tiers, its stair and shrine, and the walls, blocks, stelae and platforms strewn
// round it, each a block of stone with bevelled edges. Large surfaces: they wear TEX.ROCK, which
// Landfall's shader paints as weathered stone (granite.ts, its ruins' branch: limestone tinted by
// the palette, courses and joints, moss on the faces that look up and in the joints), in the map's
// full material program. Each block a shade of its own, darker at its foot, as damp creeps up from
// the forest floor. A ruin's vertex carries its tint and its moss in its texture coordinates, which
// the granite does not read: u = RUIN_MARK - 100 * warmth, v its moss.
import { hash } from '../../shared/maths/hash';
import { TEX } from '../../shared/types';
import { unit, type Vec3 } from '../mesh';
import { ease } from '../shape/ease';
import { quad } from '../shape/emit';
import type { Cove } from '../../shared/beach/cove';
import { BEVEL, FOOT_DAMP, RUIN_MARK, SHADE, TIER } from './data';

/**
 * One block from lo to hi, its edges cut at 45 degrees `c` deep (at most a third of its thinnest
 * side), its bottom left out (in the ground): five faces, the bevels and corners round them, flat
 * shaded, the texture along each face's main plane.
 */
export const block = (
  o: number[],
  lo: Vec3,
  hi: Vec3,
  c: number,
  shade: number,
  [warm, moss]: number[],
) => {
  const d = Math.min(c, ...hi.map((h, i) => (h - lo[i]) / 3));
  /** The point of the corner with sides s (bits 1 x, 2 y, 4 z) that lies on its face across the axis k. */
  const p = (b: number, k: number): Vec3 =>
    [0, 1, 2].map(i => {
      const high = (b >> i) & 1;
      const at = high ? hi[i] : lo[i];
      return i === k ? at : at + (high ? -d : d);
    }) as Vec3;
  /** The outward way of the sides `b` on the axes of `mask`. */
  const out = (b: number, mask: number): Vec3 =>
    unit([0, 1, 2].map(i => ((mask >> i) & 1 ? ((b >> i) & 1 ? 1 : -1) : 0)) as Vec3);
  const put = (q: Vec3[], n: Vec3) => {
    // No face under the ground: the bottom, and what looks down.
    if (n[1] < -0.5) {
      return;
    }
    quad(
      q,
      () => n,
      i => {
        const v = q[i];
        const damp = FOOT_DAMP + (1 - FOOT_DAMP) * ease((v[1] - lo[1] - 0.5) / 1.5);
        o.push(...v, ...n, RUIN_MARK - 100 * warm, moss, TEX.ROCK, shade * damp);
      },
    );
  };
  for (let k = 0; k < 3; k++) {
    const [a, b] = [1 << ((k + 1) % 3), 1 << ((k + 2) % 3)];
    for (const side of [0, 1 << k]) {
      put(
        [side, side | a, side | a | b, side | b].map(e => p(e, k)),
        out(side, 1 << k),
      );
    }
    // The four bevels along the axis k, between the faces across the two other axes.
    const [i, j] = [(k + 1) % 3, (k + 2) % 3];
    for (const e of [0, a, b, a | b]) {
      put([p(e, i), p(e, j), p(e | (1 << k), j), p(e | (1 << k), i)], out(e, a | b));
    }
  }
  for (let e = 0; e < 8; e++) {
    const t = [p(e, 0), p(e, 1), p(e, 2)];
    put([t[0], t[1], t[2], t[2]], out(e, 7));
  }
};

/**
 * The stone's tint from the beach's palette (Cove.sand's pale sand): its warmth, 0 a grey stone by a
 * basalt or pale grey sand, 1 an ochre limestone by a warm one; and its shade, darker by a dark sand.
 */
export const tint = (sand?: number[]) => {
  const [r, g, b] = sand ?? [0.64, 0.59, 0.48];
  const lum = (r + g + b) / 3;
  return {
    warm: Math.min(Math.max((r - b) / 0.3, 0), 0.99),
    dark: 0.75 + 0.4 * Math.min(lum / 0.6, 1),
  };
};

/** The ruins' blocks (x0, y0, z0, x1, y1, z1), as WorldDef.cove.ruins lists them, in the renderer's format; a terrace's tiers with their rim course. */
export const ruins = (cove?: Cove): number[] => {
  const o: number[] = [];
  const { warm, dark } = tint(cove?.sand?.[0]);
  const key = (b: number[]) => b.map(v => v.toFixed(4)).join();
  const tiers = new Set((cove?.terraces ?? []).map(key));
  (cove?.ruins ?? []).forEach((b, s) => {
    const [x0, y0, z0, x1, y1, z1] = b;
    if (!tiers.has(key(b))) {
      const shade = dark * (SHADE[0] + (SHADE[1] - SHADE[0]) * hash(s, 3, 47));
      block(o, [x0, y0, z0], [x1, y1, z1], BEVEL, shade, [warm, hash(s, 4, 47)]);
      return;
    }
    // The tier's body to under its rim, clean stone; the rim course over it, out past its faces.
    const shade = dark * TIER.shade * (0.95 + 0.1 * hash(s, 3, 48));
    const { rim, out, bevel, moss } = TIER;
    block(o, [x0, y0, z0], [x1, y1 - rim, z1], BEVEL, shade, [warm, 0]);
    block(o, [x0 - out, y1 - rim, z0 - out], [x1 + out, y1, z1 + out], bevel, shade * 1.12, [
      warm,
      moss * (0.8 + 0.4 * hash(s, 4, 48)),
    ]);
  });
  return o;
};
