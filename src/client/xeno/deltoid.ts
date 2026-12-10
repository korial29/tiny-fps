// The xenomorph's deltoids: a muscular ball over each shoulder joint, drawn down into the arm,
// banded, baked into the skin (shape() in skin/shape/build.ts) so the shader poses it
// with the collarbone and the arm.
import type { Vec3 } from '../mesh';
import { JOINT as J, XENO_SHOULDER, rest, solve } from '../rig';
import { SCALE_X } from '../skin/data/pose';
import { SHOULDER_OUT } from '../skin/data/arm';
import { REGION } from '../skin/head';
import { soft } from '../skin/shape/relax';
import { Bake } from './back';
import type { Baked } from './back';
import {
  DELTOID_AT,
  DELTOID_BANDS,
  DELTOID_CREST,
  DELTOID_CROWN,
  DELTOID_DEEP,
  DELTOID_DOWN,
  DELTOID_END,
  DELTOID_GROOVE,
  DELTOID_IN,
  DELTOID_R,
  DELTOID_RAMP,
  DELTOID_ROWS,
  DELTOID_SHIFT,
  DELTOID_SIDES,
  DELTOID_TOP,
} from './data/deltoid';

const deltoids: Baked[][] = [];

/** Both deltoids at a level of detail, the right's first; none for the eye's own body. */
export const deltoidOf = (lod: number): Baked[] =>
  (deltoids[lod] ??= DELTOID_ROWS[lod] ? [1, -1].map(m => ball(lod, m)) : []);

/** The bands' facets (as facet() in skin/xeno.ts): a groove `d` deep at each band's edge, its crest raised. */
const band = (q: number, n: number, d: number) => {
  if (n < 2 * DELTOID_BANDS) {
    return 1;
  }
  const f = ((q * DELTOID_BANDS) / (2 * Math.PI)) % 1;
  const off = Math.min(f, 1 - f);
  return off < 1e-3 ? 1 - d : Math.abs(off - 0.5) < 1e-3 ? 1 + DELTOID_CREST * d : 1;
};

const ball = (lod: number, m: number): Baked => {
  const [man, xeno] = [solve(rest()).pos, solve(rest([0, 0, 0], 0, 2)).pos];
  const [clav, arm] = m > 0 ? [J.CLAVICLE_R, J.ARM_R] : [J.CLAVICLE_L, J.ARM_L];
  const [rows, n] = [DELTOID_ROWS[lod], DELTOID_SIDES[lod]];
  const c = [0, 1, 2].map(r => xeno[arm][r] + (r ? 1 : m) * DELTOID_AT[r]);
  const out = new Bake();
  const R = DELTOID_R;
  const grid = Array.from({ length: rows + 1 }, (_, h) => {
    // From its top (0) round to its widest (PI / 2), then drawn down the arm and narrowed into it,
    // its last row sunk under the arm's skin: no point, no step where the arm takes it on.
    const a = (h / rows) * Math.PI;
    const low = Math.max(a / Math.PI - 0.5, 0) * 2;
    const y = Math.cos(a) * R * (low > 0 ? DELTOID_DOWN : 1);
    const k = low > 0 ? 1 - (1 - DELTOID_END) * soft(low) : Math.sin(a);
    // The arm's share: the collarbone's at the top, all the arm's from its widest down.
    const w = DELTOID_TOP + (1 - DELTOID_TOP) * soft(a / (Math.PI / 2));
    const spots = Array.from({ length: k > 1e-6 ? n : 1 }, (_, i) => {
      // Round from the front, outward positive (the skin's lofts' way).
      const q = (i * 2 * Math.PI) / n;
      const [s, co] = [Math.sin(q), Math.cos(q)];
      // Faded out over its top: crowded round the pole, their crests drew a crown of points.
      const f = band(q, n, DELTOID_GROOVE * soft((a - DELTOID_CROWN[0]) / DELTOID_CROWN[1]));
      // Its inner side drawn in and down to the neck, a slope the trapezius takes on, not a wall.
      const ramp = s < 0 ? -s * (1 - low) : 0;
      const p: Vec3 = [
        c[0] + m * R * k * f * s * (s > 0 ? 1 : DELTOID_IN + DELTOID_RAMP[0] * ramp),
        c[1] + y - R * k * DELTOID_RAMP[1] * ramp,
        c[2] - R * DELTOID_DEEP * k * f * co + DELTOID_SHIFT * soft(low),
      ];
      const nm: Vec3 = [m * s * Math.sin(a), Math.cos(a), -co * Math.sin(a)];
      return [back(p, man, xeno, clav, arm, w, m), nm] as [Vec3, Vec3];
    });
    return out.row(spots, clav, arm, w);
  });
  out.sheet(grid, REGION.JACKET);
  return out;
};

/**
 * A point of the xenomorph's rest skeleton back on the man's rest mesh (as back() in ankle.ts),
 * less the shoulder's shift out that retarget() (skin/pose.ts) gives the collarbone's share of
 * the skin over the shoulder's opening (SHOULDER_OUT).
 */
const back = (p: Vec3, man: Vec3[], xeno: Vec3[], a: number, b: number, w: number, m: number) => {
  const q = p.map((v, r) => {
    const [sa, sb] = [SCALE_X[a][r], SCALE_X[b][r]];
    const off = (1 - w) * (xeno[a][r] - sa * man[a][r]) + w * (xeno[b][r] - sb * man[b][r]);
    return (v - off) / ((1 - w) * sa + w * sb);
  }) as Vec3;
  const [x0, x1, y0] = SHOULDER_OUT;
  q[0] -=
    m *
    XENO_SHOULDER *
    (1 - w) *
    soft((Math.abs(q[0]) - x0) / (x1 - x0)) *
    soft((q[1] - y0) / 0.01);
  return q;
};
