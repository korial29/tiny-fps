// The silk lacing of the ninja's shoulder pads (the user, 2026-12-06: odoshi in the team's colour
// binding the lames): pairs of braided cords that come up out of a punched hole near each upper
// lame's lower edge, run down over that edge and go into a hole in the lame under it, binding one
// to the next. Full detail only: on a far runner a cord is under a pixel wide.
import type { Vec3 } from '../mesh';
import { EDGE_STEP, HOLE, LACE, LACES, LACE_DARK } from './data/lacing';

export { HOLE, LACE, LACES, LACE_DARK, LACE_SHADE, PUNCHED } from './data/lacing';

/**
 * Lays the cords with `quad` (the pads' own: corners wound to face their normal), on the pad whose
 * top at x, z is `top`, lame `i` ending at `end(i, z)` along x (the top lame the last): over the
 * end of each lame but the lowest, a cord from a hole in it, over its edge, to a hole in the next.
 * A cord is a ridge of two strips, each side draped over the edge, its ends sunk into its holes; a
 * hole a dark hexagon just over the steel.
 */
export const lacing = (
  top: (x: number, z: number) => number,
  end: (i: number, z: number) => number | undefined,
  quad: (p: Vec3[], shade: number) => void,
  /** Where the cords run across the lames (the pads' LACES.z; the forearm guards' a single pair). */
  zs = LACES.z,
) => {
  const { width, ridge, lift, step, over, under, sink, hole, drape } = LACES;
  /** A hole at x, z, wound to face up. */
  const punch = (x: number, z: number) => {
    const h = Array.from({ length: 6 }, (_, k): Vec3 => {
      const [px, pz] = [
        x + hole * Math.cos((k * Math.PI) / 3),
        z + hole * Math.sin((k * Math.PI) / 3),
      ];
      return [px, top(px, pz) + lift / 2, pz];
    });
    quad([h[0], h[1], h[2], h[3]], HOLE);
    quad([h[3], h[4], h[5], h[0]], HOLE);
  };
  for (const z of zs) {
    for (const lame of [1, 2]) {
      const e = end(lame, z);
      if (e === undefined) {
        continue;
      }
      const [x0, x1] = [e - over, e + under];
      punch(x0, z);
      punch(x1, z);
      // Even steps along, and a step each side of the edge it falls over.
      const xs = Array.from({ length: Math.ceil((x1 - x0) / step) + 1 }, (_, k) =>
        Math.min(x0 + k * step, x1),
      );
      xs.push(e - EDGE_STEP, e + EDGE_STEP);
      xs.sort((a, b) => a - b);
      const n = xs.length - 1;
      /** A line along the cord, `d` across it: on the steel, falling no steeper than drape, its ends in the holes. */
      const line = (d: number) => {
        const ps = xs.map((x): Vec3 => [x, top(x, z + d) + lift, z + d]);
        ps.forEach((p, k) => {
          if (k) {
            p[1] = Math.max(p[1], ps[k - 1][1] - drape * (p[0] - ps[k - 1][0]));
          }
        });
        ps[0][1] -= sink;
        ps[n][1] -= sink;
        return ps;
      };
      const [a, b, mid] = [line(-width / 2), line(width / 2), line(0)];
      const crest = mid.map(([x, y, zz], k): Vec3 => [
        x,
        Math.max(y, a[k][1], b[k][1]) + (k && k < n ? ridge : 0),
        zz,
      ]);
      // The braid: every other step a shade darker.
      for (let k = 0; k < n; k++) {
        const shade = k % 2 ? LACE : LACE_DARK;
        quad([a[k], a[k + 1], crest[k + 1], crest[k]], shade);
        quad([crest[k], crest[k + 1], b[k + 1], b[k]], shade);
      }
    }
  }
};
