// The landing's headlands (shared/beachhead/heads.ts), drawn: Landfall's granite blocks, cut to the
// face a body meets (the user, 2026-12-22: no rock one goes through). Near that face the blocks'
// triangles are halved until they follow it, each edge the same way from both its sides: no crack.
import { HEADLANDS, headZ } from '../../shared/beachhead/heads';
import { gy } from '../../shared/beachhead/ground';
import { rock } from '../jungle/rocks';
import { STRIDE } from '../mesh';

/** An edge longer than `edge` m is halved where its middle would stand `off` m off what is drawn there; rock within `pull` m behind the face is drawn out to it. */
const CUT = { edge: 0.8, pull: 1.2, off: 0.06 };

type V = number[];
const mid = (a: V, b: V): V => a.map((v, k) => (v + b[k]) / 2);

export const headlands = (out: number[]) => {
  for (const b of HEADLANDS) {
    const side = b[1] < 0 ? -1 : 1;
    /** How far a point stands out of the face, into the beach. */
    const over = (v: V) => (v[2] - headZ(v[0], side)) * -side;
    /** How far out of the face it is drawn: at most on it; by a body, the rock that leans back from it drawn out to it. */
    const drawnAt = (v: V) => {
      const d = over(v);
      const p = CUT.pull * (1 - Math.min(Math.max((v[1] - gy(v[0], v[2]) - 2.2) / 1.5, 0), 1));
      return d > -p ? 0 : d > -2 * p ? 2 * (d + p) : d;
    };
    const o: number[] = [];
    rock(o, gy, b, 4);
    /** Its z once cut. */
    const cut = (v: V) => headZ(v[0], side) - drawnAt(v) * side;
    const long = (a: V, c: V) =>
      Math.max(over(a), over(c)) > -2 * CUT.pull &&
      Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) > CUT.edge &&
      [0.25, 0.5, 0.75].some(t => {
        const at = a.map((v, k) => v + (c[k] - v) * t);
        return Math.abs(cut(at) - (cut(a) + (cut(c) - cut(a)) * t)) > CUT.off;
      });
    const emit = (t: V[]) => {
      // Wholly out of the face and flat on it: still drawn, it is the face.
      for (const v of t) {
        const d = drawnAt(v);
        if (d === over(v)) {
          out.push(...v);
          continue;
        }
        const z = headZ(v[0], side);
        const slope = (headZ(v[0] + 0.5, side) - headZ(v[0] - 0.5, side)) * -side;
        const l = Math.hypot(slope, 1);
        const p = [...v];
        p[2] = z - d * side;
        if (!d) {
          [p[3], p[4], p[5]] = [-slope / l, 0, -side / l];
        }
        out.push(...p);
      }
    };
    const split = (t: V[], deep: number) => {
      const m = [0, 1, 2].map(k =>
        long(t[k], t[(k + 1) % 3]) ? mid(t[k], t[(k + 1) % 3]) : undefined,
      );
      const n = m.filter(Boolean).length;
      if (!n || deep > 5) {
        return emit(t);
      }
      const go = (...q: V[]) => split(q, deep + 1);
      if (n === 3) {
        go(t[0], m[0]!, m[2]!);
        go(m[0]!, t[1], m[1]!);
        go(m[2]!, m[1]!, t[2]);
        go(m[0]!, m[1]!, m[2]!);
        return;
      }
      if (n === 1) {
        const k = m.findIndex(Boolean);
        go(t[k], m[k]!, t[(k + 2) % 3]);
        go(m[k]!, t[(k + 1) % 3], t[(k + 2) % 3]);
        return;
      }
      // Two: the edge left whole is k's.
      const k = m.findIndex(v => !v);
      const [a, c, d] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]];
      const [cd, da] = [m[(k + 1) % 3]!, m[(k + 2) % 3]!];
      go(da, cd, d);
      go(a, c, cd);
      go(a, cd, da);
    };
    for (let i = 0; i < o.length; i += 3 * STRIDE) {
      split(
        [0, 1, 2].map(k => o.slice(i + k * STRIDE, i + (k + 1) * STRIDE)),
        0,
      );
    }
  }
};
