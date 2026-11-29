// The bunker's hatch (the user, 2026-11-29): a concrete collar round the opening in the clearing,
// and its two steel leaves thrown open on their hinges along the long sides, past upright, olive
// paint worn on ribs and a hand wheel. Drawn only: the stair's brushes are the way down.
import { BUNKER, ZED } from '../../shared/beach';
import type { Vec3 } from '../mesh';
import { slab, vert } from '../station/kit';
import type { Out } from '../station/kit';
import { COLLAR } from './clear';

const MID = ZED / 2;

const CONCRETE = [0.3, 0.3, 0.28];
const OLIVE = [0.26, 0.29, 0.19];
const RIB = [0.33, 0.36, 0.25];
const RUST = [0.3, 0.17, 0.09];
const IRON = [0.14, 0.14, 0.15];

/**
 * A box round its middle `c` along the axes `u`, `v`, `w` (units), `a` `b` `d` its half sizes on
 * them: the hatch's leaves stand turned.
 */
export const obox = (
  o: Out,
  c: Vec3,
  [u, v, w]: [Vec3, Vec3, Vec3],
  [a, b, d]: Vec3,
  rgb: number[],
) => {
  const p = (i: number, j: number, k: number): Vec3 => [
    c[0] + i * a * u[0] + j * b * v[0] + k * d * w[0],
    c[1] + i * a * u[1] + j * b * v[1] + k * d * w[1],
    c[2] + i * a * u[2] + j * b * v[2] + k * d * w[2],
  ];
  const neg = (n: Vec3): Vec3 => [-n[0], -n[1], -n[2]];
  // Each face: its normal and its corners counter-clockwise seen from outside.
  const faces: [Vec3, Vec3[]][] = [
    [u, [p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), p(1, -1, 1)]],
    [neg(u), [p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)]],
    [v, [p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1)]],
    [neg(v), [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)]],
    [w, [p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)]],
    [neg(w), [p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), p(1, -1, -1)]],
  ];
  for (const [n, q] of faces) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      vert(o, q[i], n, rgb, -1);
    }
  }
};

/** How far past upright the leaves fell open, radians. */
const OPEN = 0.35;

export const hatch = (o: Out) => {
  const { HATCH, W, ROOF } = BUNKER;
  const [x0, x1] = HATCH;
  const [y0, y1] = [ROOF - 0.02, ROOF + 0.14];
  const c = COLLAR;
  // The collar: a frame of concrete round the opening, its inner faces down the shaft a little.
  slab(o, [x0 - c, y0, MID - W - c], [x1 + c, y1, MID - W], CONCRETE);
  slab(o, [x0 - c, y0, MID + W], [x1 + c, y1, MID + W + c], CONCRETE);
  slab(o, [x0 - c, y0, MID - W], [x0, y1, MID + W], CONCRETE);
  slab(o, [x1, y0, MID - W], [x1 + c, y1, MID + W], CONCRETE);
  // A steel lip round the opening's edge.
  slab(o, [x0 - 0.06, y1, MID - W - 0.06], [x1 + 0.06, y1 + 0.03, MID - W], IRON);
  slab(o, [x0 - 0.06, y1, MID + W], [x1 + 0.06, y1 + 0.03, MID + W + 0.06], IRON);
  // The leaves, each hinged on the collar's inner edge of its side and fallen open past upright.
  const len = (x1 - x0) / 2 + 0.05;
  const half = W / 2 + 0.03;
  const mid = (x0 + x1) / 2;
  for (const s of [-1, 1]) {
    const hinge: Vec3 = [mid, y1 + 0.03, MID + s * W];
    // Up the leaf from its hinge, and its outer face's normal.
    const up: Vec3 = [0, Math.cos(OPEN), s * Math.sin(OPEN)];
    const n: Vec3 = [0, -Math.sin(OPEN), s * Math.cos(OPEN)];
    const at = (k: number, l: number): Vec3 => [
      mid,
      hinge[1] + up[1] * k + n[1] * l,
      hinge[2] + up[2] * k + n[2] * l,
    ];
    const axes: [Vec3, Vec3, Vec3] = [[1, 0, 0], up, n];
    obox(o, at(half, 0.04), axes, [len, half, 0.04], OLIVE);
    // Ribs across the outer face, and the rust along the leaf's free edge.
    for (const k of [0.25, 0.6, 0.95]) {
      obox(o, at(k, 0.1), axes, [len - 0.05, 0.04, 0.025], RIB);
    }
    obox(o, at(2 * half - 0.03, 0.04), axes, [len, 0.035, 0.045], RUST);
    // The hinges: three knuckles along the edge.
    for (const dx of [-len + 0.25, 0, len - 0.25]) {
      slab(
        o,
        [mid + dx - 0.12, hinge[1] - 0.05, hinge[2] - 0.06],
        [mid + dx + 0.12, hinge[1] + 0.07, hinge[2] + 0.06],
        IRON,
      );
    }
    // A hand wheel on the inner face of the north leaf: a hub and four spokes, square.
    if (s > 0) {
      const hub = at(half, -0.06);
      obox(o, hub, axes, [0.05, 0.05, 0.05], IRON);
      for (const [a, b] of [
        [0.22, 0.02],
        [0.02, 0.22],
      ]) {
        obox(o, at(half, -0.08), axes, [a, b, 0.015], IRON);
      }
      for (const [dx, k] of [
        [-0.22, 0],
        [0.22, 0],
        [0, -0.22],
        [0, 0.22],
      ]) {
        const p = at(half + k, -0.08);
        obox(o, [p[0] + dx, p[1], p[2]], axes, [k ? 0.2 : 0.02, k ? 0.02 : 0.2, 0.02], IRON);
      }
    }
  }
};
