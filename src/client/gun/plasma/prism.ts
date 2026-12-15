// The plasma pistol's flat-faced pieces (the user, 2026-12-15: bevelled, not round): a polygon
// carried through stations, each face flat shaded and turned away from the piece's spine, and the
// repaint that gives a piece its finish after the kit made it.
import { STRIDE, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { quad, vertex } from '../../shape/emit';
import type { Paint } from '../loft';

/** Appends the flat face `q` (3 or 4 corners) painted `paint`, wound and lit to face `toward`. */
export const face = (out: number[], q: Vec3[], toward: Vec3, paint: Paint) => {
  const c = q.length == 3 ? [q[0], q[1], q[2], q[2]] : q;
  const f = cross(sub(c[2], c[0]), sub(c[3], c[1]));
  if (Math.hypot(...f) < 1e-14) {
    return;
  }
  const n = unit(dot(f, toward) < 0 ? (f.map(v => -v) as Vec3) : f);
  const put = (i: number) => {
    const [r, g, l, b] = paint(c[i], n);
    vertex(out, c[i], n, [r, g, b], l);
  };
  if (q.length == 3) {
    (dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), n) < 0 ? [0, 2, 1] : [0, 1, 2]).forEach(put);
    return;
  }
  quad(c, () => n, put);
};

/** The mean of the points `q`. */
const centre = (q: Vec3[]): Vec3 =>
  [0, 1, 2].map(i => q.reduce((m, p) => m + p[i], 0) / q.length) as Vec3;

/**
 * Appends the prism through `rings` (each the same polygon's corners, in order round it), closed by flat caps at
 * the ends `caps` asks for (an end buried in another piece needs none): each side face turned away from the spine (its middle from it) `spine(ring index)`, each cap
 * away from the next ring. The polygon need not be convex, only seen whole from its spine.
 */
export const prism = (
  out: number[],
  rings: Vec3[][],
  spine: (i: number) => Vec3,
  paint: Paint,
  caps = [true, true],
) => {
  rings.slice(1).forEach((b, i) => {
    const a = rings[i];
    const s = spine(i);
    a.forEach((p, k) => {
      const q = [p, a[(k + 1) % a.length], b[(k + 1) % b.length], b[k]];
      face(out, q, sub(centre(q), s), paint);
    });
  });
  for (const [r, o] of [
    [rings[0], rings[1]],
    [rings[rings.length - 1], rings[rings.length - 2]],
  ].filter((_, i) => caps[i])) {
    const m = centre(r);
    r.forEach((p, k) => face(out, [m, p, r[(k + 1) % r.length]], sub(m, centre(o)), paint));
  }
};

/** Paints the vertices of `out` from the float `from` on with `paint`: colour and layer from place and normal. */
export const repaint = (out: number[], from: number, paint: Paint) => {
  for (let i = from; i < out.length; i += STRIDE) {
    const [r, g, l, b] = paint(
      [out[i], out[i + 1], out[i + 2]],
      [out[i + 3], out[i + 4], out[i + 5]],
    );
    [out[i + 6], out[i + 7], out[i + 8], out[i + 9]] = [r, g, l, b];
  }
};
