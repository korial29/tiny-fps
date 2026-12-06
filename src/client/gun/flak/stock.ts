// The flak shotgun's walnut stock with its rubber pad, and the action's steel tongues over it.
import { cross, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { grained, polish, rubber } from './paint';
import { B, at, section, skin } from './shape';

/** The stock's side, in Blender (y, z): its top line from the wrist back to the butt, its bottom line, and the butt pad's two edges. */
const TOP = [
  [-0.044, 0.079],
  [-0.068, 0.0785],
  [-0.09, 0.0745],
  [-0.115, 0.068],
  [-0.1429, 0.0497],
  [-0.165, 0.0311],
  [-0.1871, 0.0125],
  [-0.203, -0.001],
];
const BOTTOM = [
  [-0.076, 0.02],
  [-0.1, 0.0185],
  [-0.112, 0.0135],
  [-0.125, 0.007],
  [-0.1334, -0.0039],
  [-0.1511, -0.0187],
  [-0.1688, -0.0335],
  [-0.183, -0.0452],
  [-0.1903, -0.0444],
];
/** The stock's half width, and how square its section is (1 an ellipse): its edges well rounded. */
const [STOCK_W, STOCK_E] = [0.019, 0.84];
/** How much wider the stock is at its front, where it meets the bosses. */
const FLARE = 0.011;
/** The radius the butt pad's edge is rounded to, and so how thick the pad stands off the wood. */
const BUTT_R = 0.007;
/** The point a fraction `t` of the way along the polyline `pl` (by length). */
const along = (pl: number[][], t: number): number[] => {
  const ls = pl.slice(1).map((p, i) => Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]));
  let d = t * ls.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ls.length; i++) {
    if (d <= ls[i] || i == ls.length - 1) {
      const k = Math.min(d / ls[i], 1);
      return [0, 1].map(j => pl[i][j] + (pl[i + 1][j] - pl[i][j]) * k);
    }
    d -= ls[i];
  }
  return pl[pl.length - 1];
};
/** A ring of the stock across from the point `t` along `top` to the one along `bottom`, `w` its half width. */
const across = (top: number[][], bottom: number[][], t: number, w: number, n: number): Vec3[] => {
  const [a, b] = [along(top, t), along(bottom, t)].map(([y, z]) => B(0, y, z));
  const h: Vec3 = [(a[0] - b[0]) / 2, (a[1] - b[1]) / 2, (a[2] - b[2]) / 2];
  const c: Vec3 = [b[0] + h[0], b[1] + h[1], b[2] + h[2]];
  return section(c, [1, 0, 0], unit(h), w, Math.hypot(...h), n, STOCK_E);
};

/**
 * The walnut stock, its side profile dropping back from the wrist at 40 degrees, extruded and
 * well rounded at its edges, its grain along it, its front rounded off over the action; the
 * black rubber pad a thin cap on the butt, its edge rounded so that the wood runs into it smooth.
 */
export const stock = (out: Out, s: number, n: number, pad: number) => {
  const body = Array.from({ length: s }, (_, i) =>
    across(TOP, BOTTOM, i / (s - 1), STOCK_W + FLARE * Math.max(0, 1 - (3.2 * i) / (s - 1)), n),
  );
  // Its front, over the action's back, rounded off forward into a point like the pad behind.
  const r0 = body[0];
  const c0 = r0.reduce<Vec3>(
    (m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n],
    [0, 0, 0],
  );
  const nose = (k: number, d: number) =>
    r0.map((p): Vec3 => [
      c0[0] + (p[0] - c0[0]) * k,
      c0[1] + (p[1] - c0[1]) * k,
      c0[2] + (p[2] - c0[2]) * k - d,
    ]);
  const rings = [
    [nose(0, 0.009)[0]],
    ...(n > 6 ? [nose(0.55, 0.0075)] : []),
    nose(0.86, 0.0045),
    ...body,
  ];
  skin(out, rings, grained(B(0, -0.135, 0.035), [0, -0.643, 0.766], [0, 0.766, 0.643]), true, true);
  // The pad: a thin cap of black rubber on the butt, out of the wood's last ring along the butt's
  // outward normal; its edge a quarter round of BUTT_R (`pad` rings), its plate flat.
  const [t, b] = [TOP[TOP.length - 1], BOTTOM[BOTTOM.length - 1]].map(([y, z]) => B(0, y, z));
  const h = unit([t[0] - b[0], t[1] - b[1], t[2] - b[2]]);
  const half = Math.hypot(t[0] - b[0], t[1] - b[1], t[2] - b[2]) / 2;
  const mid: Vec3 = [(t[0] + b[0]) / 2, (t[1] + b[1]) / 2, (t[2] + b[2]) / 2];
  const N = unit(cross([1, 0, 0], h));
  const cap = (a: number): Vec3[] => {
    const [o, d] = [BUTT_R * Math.sin(a), BUTT_R * (1 - Math.cos(a))];
    return section(at(mid, [N, o]), [1, 0, 0], h, STOCK_W - d, half - d, n, STOCK_E);
  };
  const edge = Array.from({ length: pad }, (_, i) => cap(((i + 1) / (pad + 1)) * (Math.PI / 2)));
  skin(out, [body[body.length - 1], ...edge, [at(mid, [N, BUTT_R])]], rubber, true, true);
};

/**
 * The steel tongues of the action over the wood's front: on each side of the top a blade that lies
 * on the stock and runs back to a point (the user's reference video, 2026-12-04), rubbed bright at
 * its edge. `TONGUE`: the share of the stock it runs over, the angle of its middle round the section
 * (0 to the right, a quarter turn the top), half its width there at the front, and how far it stands
 * off the wood.
 */
const TONGUE = { to: 0.26, mid: 1.12, half: 0.2, off: 0.0024 };
export const tongues = (out: Out) => {
  const { to, mid, half, off } = TONGUE;
  const [rows, n] = [4, 2];
  for (const s of [-1, 1]) {
    const rings = Array.from({ length: rows + 1 }, (_, i) => {
      const u = i / rows;
      const [t, w] = [u * to, STOCK_W + FLARE * Math.max(0, 1 - 3.2 * u * to)];
      const [a, b] = [along(TOP, t), along(BOTTOM, t)].map(([y, z]) => B(0, y, z));
      const h: Vec3 = [(a[0] - b[0]) / 2, (a[1] - b[1]) / 2, (a[2] - b[2]) / 2];
      const c: Vec3 = [b[0] + h[0], b[1] + h[1], b[2] + h[2]];
      const l = Math.hypot(...h);
      // Narrower toward its point, in a curve; its edges sunk in the wood.
      const g = half * (1 - u ** 1.6);
      return Array.from({ length: n + 1 }, (_, k): Vec3 => {
        const v = (2 * k) / n - 1;
        const f = mid + g * v;
        const o = off * (1 - 1.3 * Math.abs(v) ** 3) + (u == 1 ? -0.5 * off : 0);
        const x = s * (w + o) * Math.cos(f) ** STOCK_E;
        return at(c, [[1, 0, 0], x], [h, ((l + o) / l) * Math.sin(Math.max(f, 0)) ** STOCK_E]);
      });
    });
    skin(out, rings, polish, false, s > 0);
  }
};
