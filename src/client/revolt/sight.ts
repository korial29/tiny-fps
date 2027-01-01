// What the city's own houses and towers hide of it (Decor.sight): a run of its vertices is left out when one of
// them stands between the eye and the whole of it. And the order its vertices are laid in, block by block, so
// that a run is a place rather than a kind of piece.
import { HALL, HOUSES, FAR, DENS } from '../../shared/revolt/data';
import type { Box } from '../../shared/revolt/data';
import type { Cells, Sight, SightOf } from '../render/cells';
import { STRIDE } from '../mesh';
import { BLOCKS, SIGHT } from './data';

type Hide = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
/** A box drawn in by `r` on its sides and its top: what is seen past its rounded corners. */
const drawn = ([x0, x1, , y1, z0, z1]: Box, r: number): Hide => [
  x0 + r,
  -3,
  z0 + r,
  x1 - r,
  y1 - r,
  z1 - r,
];
const { w1, w3, sw1, sw2, n1, n2, se1, se2, e1, e2 } = HOUSES;
const { x, z0, z1, top, tower } = HALL;
/** The houses, the shut dens behind them and the towers: w2 is run through and the station is open. */
const HIDES: readonly Hide[] = [
  ...[w1, w3, sw1, sw2, n1, n2, se1, se2, e1, e2].map(b => drawn(b, SIGHT.house)),
  ...DENS.map(d => drawn([d.x0, d.x1, d.y, d.top, d.z0, d.z1], SIGHT.house)),
  drawn([-x, x, 0, top, z0, z1], SIGHT.house),
  drawn([-x, x, 0, tower, z0, z1], SIGHT.tower),
  ...FAR.map(b => drawn(b, SIGHT.tower)),
];

/**
 * Whether the segment from `e` to the point (x, y, z) meets a box. The points a box hides are a convex set: a run
 * whose eight corners it hides is hidden whole.
 */
const meets = (h: Hide, e: ArrayLike<number>, x: number, y: number, z: number) => {
  let [t0, t1] = [0, 1];
  for (let k = 0; k < 3; k++) {
    const p = e[k];
    const d = (k === 0 ? x : k === 1 ? y : z) - p;
    if (Math.abs(d) < 1e-9) {
      if (p < h[k] || p > h[k + 3]) {
        return false;
      }
      continue;
    }
    const [a, b] = [(h[k] - p) / d, (h[k + 3] - p) / d];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) {
      return false;
    }
  }
  return true;
};

/** Whether the box `h` hides the run whose bounds start at `o` in `b`. One that reaches into it (its rooms, its front) is never hidden by it. */
const hides = (h: Hide, e: ArrayLike<number>, b: Float32Array, o: number) => {
  if (
    b[o] < h[3] &&
    b[o + 3] > h[0] &&
    b[o + 1] < h[4] &&
    b[o + 4] > h[1] &&
    b[o + 2] < h[5] &&
    b[o + 5] > h[2]
  ) {
    return false;
  }
  for (let c = 0; c < 8; c++) {
    if (!meets(h, e, b[o + (c & 1) * 3], b[o + 1 + (c & 2 ? 3 : 0)], b[o + 2 + (c & 4 ? 3 : 0)])) {
      return false;
    }
  }
  return true;
};

/** Decor.sight: worked out again when the eye has moved `SIGHT.step`, which the boxes are drawn in by as well. */
export const sight: SightOf = (_, [{ n, box }]: readonly Cells[]): Sight => {
  const on = new Uint8Array(n).fill(1);
  const last = [Infinity, 0, 0];
  const near: Hide[] = [];
  return (_m, eye) => {
    if (Math.hypot(eye[0] - last[0], eye[1] - last[1], eye[2] - last[2]) < SIGHT.step) {
      return on;
    }
    [last[0], last[1], last[2]] = [eye[0], eye[1], eye[2]];
    near.length = 0;
    for (const h of HIDES) {
      // None round the eye itself: a death's camera may look out of a wall.
      if (
        eye[0] < h[0] - 1 ||
        eye[0] > h[3] + 1 ||
        eye[1] > h[4] + 1 ||
        eye[2] < h[2] - 1 ||
        eye[2] > h[5] + 1
      ) {
        near.push(h);
      }
    }
    for (let r = 0; r < n; r++) {
      let seen = 1;
      for (const h of near) {
        if (hides(h, eye, box, r * 6)) {
          seen = 0;
          break;
        }
      }
      on[r] = seen;
    }
    return on;
  };
};

/** The triangles of `v` laid again block by block, in their order within each. */
export const inBlocks = (v: readonly number[]): number[] => {
  const blocks = new Map<number, number[]>();
  const T = STRIDE * 3;
  for (let o = 0; o < v.length; o += T) {
    const [cx, cy, cz] = [0, 1, 2].map(
      k => (v[o + k] + v[o + STRIDE + k] + v[o + 2 * STRIDE + k]) / 3,
    );
    const up = cy > BLOCKS.low;
    const size = up ? BLOCKS.high : BLOCKS.tile;
    const j = up ? 1 + Math.floor((cy - BLOCKS.low) / BLOCKS.high) : 0;
    const k = j * 1e4 + Math.floor((cx + 500) / size) * 100 + Math.floor((cz + 500) / size);
    let b = blocks.get(k);
    if (!b) {
      blocks.set(k, (b = []));
    }
    b.push(o);
  }
  const out: number[] = [];
  for (const [, b] of [...blocks].sort((p, q) => p[0] - q[0])) {
    for (const o of b) {
      for (let i = o; i < o + T; i++) {
        out.push(v[i]);
      }
    }
  }
  return out;
};
