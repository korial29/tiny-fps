// Seraphfall's back seen from afar (docs/SERAPH.md), drawn only: what makes the deck read as a body.
// The small of the back swells from under the walked slab's tail end to the pelvis, the vertebrae's
// spines standing through it as a ridge, and the slab's long edges roll down into the flanks
// either side of the lanes (never over a floor, never across the Ribs' arcade or the Halo's run).
import { cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { grid } from '../shape/grid';
import { ease } from '../shape/ease';
import { old } from './rib';

/** A surface `at(u, v)` over [0, 1] squared, its normals from the surface, turned to face `out(p)`. */
const sheet = (
  o: number[],
  rows: number,
  cols: number,
  at: (u: number, v: number) => Vec3,
  out: (p: Vec3) => Vec3,
  k = 1,
) => {
  const e = 1e-3;
  grid(o, rows, cols, (i, j) => {
    const [u, v] = [i / rows, j / cols];
    const p = at(u, v);
    const a = at(u + e, v);
    const b = at(u, v + e);
    let m = unit(
      cross([a[0] - p[0], a[1] - p[1], a[2] - p[2]], [b[0] - p[0], b[1] - p[1], b[2] - p[2]]),
    );
    const w = out(p);
    if (m[0] * w[0] + m[1] * w[1] + m[2] * w[2] < 0) {
      m = [-m[0], -m[1], -m[2]];
    }
    return [p, m, old(p, k)];
  });
};

/**
 * The small of the back, on the centre line `mid`: from `x1` (just short of the slab's tail end, a
 * little under its top `high`) to `x0` over the pelvis, a half barrel narrowing and sinking.
 */
export const lumbar = (o: number[], mid: number, x0: number, x1: number, high: number) => {
  sheet(
    o,
    20,
    14,
    (u, v) => {
      const x = x1 + (x0 - x1) * u;
      // Its section: a half ellipse, wide at the ribs, narrow at the waist, flaring a little at the hips.
      const w = 10.5 - 5.5 * ease(u * 1.4) + 1.5 * ease((u - 0.75) / 0.25);
      const h = 4.5 - 1.5 * u;
      const top = high - 0.8 - 3.5 * u * u;
      const th = (v - 0.5) * Math.PI * 1.05;
      // The ridge of the spine dips into a groove between the two long muscles.
      const groove = 0.5 * Math.exp(-((th / 0.18) ** 2));
      return [x, top - h * (1 - Math.cos(th)) - groove, mid + w * Math.sin(th)];
    },
    p => [0, 1, (p[2] - mid) * 0.2],
    0.95,
  );
};

/**
 * Red's flank (mirrored by the caller): under the back slab's long edge at `edge` (z), a roll of
 * the body falling from under its ledge, over x [`a`, `b`], its ends tucked in.
 */
export const flank = (o: number[], edge: number, a: number, b: number, high: number) => {
  sheet(
    o,
    Math.max(4, Math.round((b - a) / 1.2)),
    7,
    (u, v) => {
      const x = a + (b - a) * u;
      // Tucked in at both ends: a roll, not a box.
      const end = Math.max(0, Math.sin(Math.PI * u)) ** 0.5;
      const t = (v * Math.PI) / 2;
      return [
        x,
        high - 0.8 - 7 * (1 - Math.cos(t)) * (0.6 + 0.4 * end),
        edge + 0.6 + 5.5 * Math.sin(t) * end,
      ];
    },
    () => [0, 0.6, 1],
    0.9,
  );
};
