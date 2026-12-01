// The flak shotgun's two collars round both barrels, each with an ember slit glowing in either side.
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { BARREL_X, BARREL_Z, RIB_W } from './constants';
import { dark, ember } from './paint';
import { B, quad, rev, skin } from './shape';

/** The flak collars: where along the barrels they start, how long, their oval's half width and height, and its middle. */
export const COLLARS = [0.23, 0.33];
export const [COLLAR_LEN, COLLAR_A, COLLAR_B, COLLAR_Z] = [0.026, 0.048, 0.0298, 0.064];
/** The slot in each collar's top that the rib passes through: 1 mm clear of it each side. */
const SLOT = RIB_W + 0.001;
/** The radius its edges are rounded to. */
const EDGE = 0.0028;

/**
 * One half of a collar on the side `s`, round its barrel from the rib's slot over the side to the
 * bottom, `m` pieces round: one skin from the inner edge of its back face over the rounded edge,
 * along its outside and over the front edge to the inner edge of its front face, so that its edges
 * are smooth (`bevel` rings each, none flat).
 */
const half = (out: Out, y0: number, s: number, m: number, bevel: number) => {
  const a0 = Math.asin(SLOT / COLLAR_A);
  /** The outline `k` of `m` from the top, `d` inside the outer oval, at Blender y `y`. */
  const O = (k: number, y: number, d = 0): Vec3 => {
    const a = a0 + ((Math.PI - a0) * k) / m;
    return B(s * (COLLAR_A - d) * Math.sin(a), y, COLLAR_Z + (COLLAR_B - d) * Math.cos(a));
  };
  /** Its inner edge, on the barrel under it, down to the gap between the barrels at the bottom. */
  const I = (k: number, y: number): Vec3 => {
    if (k == m) {
      return B(0, y, 0.052);
    }
    const o = O(k, y);
    const [dx, dz] = [o[0] - s * BARREL_X, o[1] + 0.025 - BARREL_Z];
    const l = Math.hypot(dx, dz);
    return B(s * BARREL_X + (dx * 0.018) / l, y, BARREL_Z + (dz * 0.018) / l);
  };
  const y1 = y0 + COLLAR_LEN;
  const ks = Array.from({ length: m + 1 }, (_, k) => k);
  // The rounded edge: a quarter circle in `bevel` steps from the end face to the side.
  const edge = Array.from({ length: bevel + 1 }, (_, j) => {
    const t = (j / bevel) * (Math.PI / 2);
    return [EDGE * (1 - Math.sin(t)), EDGE * (1 - Math.cos(t))];
  });
  const rings = [
    ks.map(k => I(k, y0)),
    ...edge.map(([dy, d]) => ks.map(k => O(k, y0 + dy, d))),
    ...[...edge].reverse().map(([dy, d]) => ks.map(k => O(k, y1 - dy, d))),
    ks.map(k => I(k, y1)),
  ];
  skin(out, rings, dark, false, s > 0);
  // The wall of the slot the rib passes through.
  quad(out, [O(0, y0, EDGE), O(0, y1, EDGE), I(0, y1), I(0, y0)], [-s, 0, 0], dark);
};

/**
 * The two collars (the user's blockout): dark, round both barrels, the rib through a slot in the
 * top of each; close in two halves with rounded edges, near and far as a band. One thin dim ember slit on each side of each, 13 mm
 * along and 3 mm high, near and close.
 */
export const collars = (out: Out, lod: number) => {
  for (const y of COLLARS) {
    if (lod < 2) {
      // Near and far, a band round both of `lod` 8 sides or 6.
      skin(
        out,
        rev(
          0,
          [
            [y, COLLAR_A, COLLAR_B],
            [y + COLLAR_LEN, COLLAR_A, COLLAR_B],
          ],
          lod ? 10 : 6,
          COLLAR_Z,
        ),
        dark,
      );
    } else {
      for (const s of [-1, 1]) {
        half(out, y, s, 3, 1);
      }
    }
    if (!lod) {
      continue;
    }
    for (const s of [-1, 1]) {
      const x = s * (COLLAR_A + 0.0003);
      const [ya, yb] = [y + COLLAR_LEN / 2 - 0.0065, y + COLLAR_LEN / 2 + 0.0065];
      quad(
        out,
        [B(x, ya, 0.0625), B(x, yb, 0.0625), B(x, yb, 0.0655), B(x, ya, 0.0655)],
        [s, 0, 0],
        ember,
      );
    }
  }
};
