// Flat outlines of the emblems' parts: their winding, their bevel's inner edge, their triangles.
import type { P } from './data';

const turn = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Twice the signed area of an outline: positive counterclockwise (x right, y up). */
export const area = (q: readonly P[]) =>
  q.reduce((s, a, i) => {
    const b = q[(i + 1) % q.length];
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0);

/**
 * A counterclockwise outline moved out by `by` (in when negative), but its edges along x = 0, the
 * seam with its mirror. A sharp corner goes out no further than twice `by`.
 */
export const offset = (q: readonly P[], by: number): P[] => {
  const edge = q.map((a, i) => {
    const b = q[(i + 1) % q.length];
    const [x, y] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(x, y);
    return [y / l, -x / l, seam(a, b) ? 0 : by];
  });
  return q.map((p, i): P => {
    const [ax, ay, a] = edge[(i + q.length - 1) % q.length];
    const [bx, by_, b] = edge[i];
    const det = ax * by_ - ay * bx;
    const [x, y] =
      Math.abs(det) < 1e-3 ? [ax * a, ay * a] : [(a * by_ - b * ay) / det, (b * ax - a * bx) / det];
    const l = Math.hypot(x, y);
    const k = by > 0 && l > 2 * by ? (2 * by) / l : 1;
    return [p[0] + x * k, p[1] + y * k];
  });
};

/** Whether an edge lies on the emblem's middle line. */
export const seam = (a: P, b: P) => Math.abs(a[0]) < 1e-6 && Math.abs(b[0]) < 1e-6;

/** The triangles of a counterclockwise outline, hollow corners allowed: its ears cut one by one. */
export const triangles = (outline: readonly P[]): P[][] => {
  const q = [...outline];
  const out: P[][] = [];
  while (q.length > 3) {
    const i = q.findIndex((b, k) => {
      const [a, c] = [q[(k + q.length - 1) % q.length], q[(k + 1) % q.length]];
      return (
        turn(a, b, c) > 1e-9 &&
        !q.some(
          p =>
            p !== a &&
            p !== b &&
            p !== c &&
            turn(a, b, p) >= 0 &&
            turn(b, c, p) >= 0 &&
            turn(c, a, p) >= 0,
        )
      );
    });
    if (i < 0) {
      throw new Error('an emblem outline crosses itself');
    }
    out.push([q[(i + q.length - 1) % q.length], q[i], q[(i + 1) % q.length]]);
    q.splice(i, 1);
  }
  return [...out, q];
};
