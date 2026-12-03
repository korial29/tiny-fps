import { add, dress, mix, smooth, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { P, panel } from '../rover/mesh';
import { FLAT, HULL, ROOF, STATIONS, WING } from './constants';

/** The hull across `a` ahead: half its width, its top and its keel, between two stations. */
export const across = (a: number): number[] => {
  const k = Math.max(
    1,
    STATIONS.findIndex(s => s[0] >= a),
  );
  const [p, q] = [STATIONS[k - 1], STATIONS[k]];
  const t = (a - p[0]) / (q[0] - p[0]);
  return [1, 2, 3].map(i => p[i] + (q[i] - p[i]) * t);
};

/** The hull's ring `a` ahead, from the top's left edge round by the right: the flat top, the shoulders, the sides, the chines and the keel. */
export const ring = (a: number): Vec3[] => {
  const [w, t, b] = across(a);
  const h = t - b;
  return [
    P(-FLAT * w, t, a),
    P(FLAT * w, t, a),
    P(w, t - 0.3 * h, a),
    P(w, b + 0.35 * h, a),
    P(0.55 * w, b, a),
    P(-0.55 * w, b, a),
    P(-w, b + 0.35 * h, a),
    P(-w, t - 0.3 * h, a),
  ];
};
/** The cockpit's sill `a` ahead, on the side `s`: the edge of the hull's top. */
export const sill = (a: number, s: number): Vec3 => {
  const [w, t] = across(a);
  return P(s * FLAT * w, t, a);
};
/** The canopy's arch `i` (0 the front one): the sill, the roof's two edges, the sill. */
export const arch = (i: number): Vec3[] => {
  const a = HULL.ARCH[i];
  const [w, y] = ROOF[i];
  return [sill(a, -1), P(-w, y, a), P(w, y, a), sill(a, 1)];
};

export const mean = (ps: Vec3[]): Vec3 => ps.reduce(add).map(v => v / ps.length) as Vec3;

/** A skin between two rings of as many corners: each side in its colour of `cols` (none: left open), facing away from the middle. */
export const skin = (o: number[], a: Vec3[], b: Vec3[], cols: (number[] | undefined)[]) => {
  const mid = mean([...a, ...b]);
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    const c = cols[i % cols.length];
    if (c) {
      panel(o, [p, a[j], b[j], b[i]], c, sub(mean([p, a[j], b[j], b[i]]), mid));
    }
  });
};
/** A flat slab between two quads of four corners (front top, back top, back bottom, front bottom), closed at both. */
export const slab = (o: number[], a: Vec3[], b: Vec3[], cols: number[][], ends = cols[2]) => {
  const mid = mean([...a, ...b]);
  skin(o, a, b, cols);
  panel(o, a, ends, sub(mean(a), mid));
  panel(o, b, ends, sub(mean(b), mid));
};
/** A wing's section `k` on the side `s`, as a slab takes it. */
export const wing = (k: number, s: number): Vec3[] => {
  const [x, le, te, top, low] = WING[k];
  return [P(s * x, top, le), P(s * x, top, te), P(s * x, low, te), P(s * x, low, le)];
};
/** A flat patch laid just over the top of the slab between the sections a and b: `u` along it (0 at a), `v` back from the leading edge. */
export const patch = (o: number[], a: Vec3[], b: Vec3[], uv: number[][], rgb: number[]) =>
  panel(
    o,
    uv.map(([u, v]) => {
      const p = mix(mix(a[0], a[1], v), mix(b[0], b[1], v), u);
      return [p[0], p[1] + 0.015, p[2]] as Vec3;
    }),
    rgb,
    [0, 1, 0],
  );

/** A unit cone, its tip at the origin, widening to radius 1 one unit ahead (-z): a flame. */
export const CONE = dress(
  smooth(
    [
      [0, 0],
      [1, 1],
    ],
    8,
  ),
  [1, 1, 1],
);
/** A small glowing bead: a navigation light. */
export const BEAD = dress(
  smooth(
    [
      [0, -0.12],
      [0.12, 0],
      [0, 0.12],
    ],
    6,
  ),
  [1, 1, 1],
);
