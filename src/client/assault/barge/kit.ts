// The barge's own shapes over the shape kit: a bevelled bar of rounded section (no bare box), the
// flat fill between two chains of points (the hull's open ends), and the paints.
import { cross, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { vertex } from '../../shape/emit';
import { section, skin } from '../../shape/sweep';
import type { Paint } from '../../shape/sweep';
import { along } from '../../shape/vec';

/** A Paint of one flat colour, lit (layer -1), or on `layer`. */
export const flat =
  (rgb: number[], layer = -1): Paint =>
  () => [rgb[0], rgb[1], layer, rgb[2]];

/**
 * A bar from `a` to `b` into `o`: its section a rounded rectangle (superellipse `e`) `ha` along
 * `X` and `hb` across it, `n` points round, its ends bevelled over `bev` m and closed: every edge
 * rounded. `X` is made square to the bar.
 */
export const slab = (
  o: number[],
  a: Vec3,
  b: Vec3,
  X: Vec3,
  ha: number,
  hb: number,
  paint: Paint,
  n = 12,
  e = 0.3,
  bev = Math.min(ha, hb) * 0.6,
) => {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const k = X[0] * d[0] + X[1] * d[1] + X[2] * d[2];
  const x = unit([X[0] - d[0] * k, X[1] - d[1] * k, X[2] - d[2] * k]);
  // X × Y = -d: the skin faces out (shape/sweep.ts skin()).
  const y = cross(x, d);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const t = Math.min(bev, l / 2.01);
  const ring = (c: Vec3, s: number) => section(c, x, y, ha * s, hb * s, n, e);
  const [s, r] = [1 - t / Math.min(ha, hb), 1];
  skin(
    o,
    [
      [a],
      ring(a, Math.max(s, 0.5)),
      ring(along(a, d, t), r),
      ring(along(b, d, -t), r),
      ring(b, Math.max(s, 0.5)),
      [b],
    ],
    paint,
  );
};

/**
 * The flat face between the chains `p` and `q` (each in order, the face between them), facing `n`:
 * triangles zipped along both by the share of each chain's length, so two chains of different
 * counts fill a U or a crescent without crossing.
 */
export const zipper = (o: number[], p: Vec3[], q: Vec3[], n: Vec3, paint: Paint) => {
  const share = (c: Vec3[]) => {
    const s = [0];
    for (let i = 1; i < c.length; i++) {
      s.push(
        s[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1], c[i][2] - c[i - 1][2]),
      );
    }
    return s.map(v => v / (s[s.length - 1] || 1));
  };
  const [sp, sq] = [share(p), share(q)];
  const put = (v: Vec3) => {
    const c = paint(v, n);
    vertex(o, v, n, [c[0], c[1], c[3]], c[2]);
  };
  let [i, j] = [0, 0];
  while (i < p.length - 1 || j < q.length - 1) {
    const stepP = j >= q.length - 1 || (i < p.length - 1 && sp[i + 1] <= sq[j + 1]);
    if (stepP) {
      [p[i], p[i + 1], q[j]].forEach(put);
      i++;
    } else {
      [p[i], q[j + 1], q[j]].forEach(put);
      j++;
    }
  }
};
