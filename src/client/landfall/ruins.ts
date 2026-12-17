// A generated Landfall's ruins on a forest seed (shared/gen/beach/forest/, WorldDef.cove.ruins):
// the pyramid's tiers, its stair and shrine, and the walls, blocks, stelae and platforms strewn
// round it, each a block of stone with bevelled edges. Large surfaces: they wear TEX.ROCK, which
// Landfall's shader paints as granite with its weathering streaks and lichen (granite.ts), in the
// map's full material program. Each block a shade of its own, darker at its foot, as moss and damp
// creep up from the forest floor.
import { hash } from '../../shared/maths/hash';
import { TEX } from '../../shared/types';
import { unit, type Vec3 } from '../mesh';
import { ease } from '../shape/ease';
import { quad } from '../shape/emit';
import { BEVEL, FOOT_DAMP, SHADE } from './data';

/**
 * One block from lo to hi, its edges cut at 45 degrees `c` deep (at most a third of its thinnest
 * side), its bottom left out (in the ground): five faces, the bevels and corners round them, flat
 * shaded, the texture along each face's main plane.
 */
const block = (o: number[], lo: Vec3, hi: Vec3, c: number, shade: number, s: number) => {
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
    const flat = Math.abs(n[1]) > Math.max(Math.abs(n[0]), Math.abs(n[2]));
    const side = Math.abs(n[0]) > Math.abs(n[2]);
    quad(
      q,
      () => n,
      i => {
        const v = q[i];
        const uv = flat ? [v[0], v[2]] : side ? [v[2] + 3 * s, v[1]] : [v[0] + 3 * s, v[1]];
        const damp = FOOT_DAMP + (1 - FOOT_DAMP) * ease((v[1] - lo[1] - 0.5) / 1.5);
        o.push(...v, ...n, uv[0], uv[1], TEX.ROCK, shade * damp);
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

/** The ruins' blocks (x0, y0, z0, x1, y1, z1), as WorldDef.cove.ruins lists them, in the renderer's format. */
export const ruins = (blocks: number[][] = []): number[] => {
  const o: number[] = [];
  blocks.forEach(([x0, y0, z0, x1, y1, z1], s) => {
    const shade = SHADE[0] + (SHADE[1] - SHADE[0]) * hash(s, 3, 47);
    block(o, [x0, y0, z0], [x1, y1, z1], BEVEL, shade, s);
  });
  return o;
};
