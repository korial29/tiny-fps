// The ninja's tabard (the user, 2026-12-25): a plain cloth down the middle of the front to mid-thigh,
// with soft folds, a dark hem and a rounded end, on one chain (hang.ts). Laid out once (sewn()) and
// bent on the chain each frame, with no allocation.
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ease, span } from '../../shape/ease';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { FOLD_SHADE, HEM, TABARD, TABARD_CLOTH } from '../data/cloth';
import { HIPS } from '../data/sash';
import { CHAIN, V, hang, spin } from './hang';

/** The numbers of a corner: across from the middle, down from the top, how far out, its normal's lean across, its shade. */
const KNOT = 5;

/** The tabard laid flat at the level `level`: three corners a triangle. */
const sewn = (level: number) => {
  const { w, len, end, hem, up, folds, deep } = TABARD;
  const [cols, rows] = [TABARD.cols[level], TABARD.rows[level]];
  const out: number[] = [];
  /** Its length at `u` across (-1 to 1): rounded. */
  const foot = (u: number) => len - end * (1 - Math.sqrt(Math.max(1 - u * u, 0)));
  /** The corner at `u` across and `v` down (shares), `d` over the cloth, of the shade `k`: flat under the belt, folded below. */
  const knot = (u: number, v: number, d: number, k?: number) => {
    const [t, on] = [u * folds * Math.PI * 0.5, ease(span(v, 0.05, 0.4))];
    const wave = Math.cos(t + 0.5);
    const lean = (Math.sin(t + 0.5) * deep * on * folds * Math.PI * 0.5) / (w / 2);
    return [(u * w) / 2, foot(u) * v, d + deep * on * wave, lean, k ?? 1 + FOLD_SHADE * on * wave];
  };
  const quad = (c: number[][]) => [0, 1, 2, 0, 2, 3].forEach(i => out.push(...c[i]));
  for (let c = 0; c < cols; c++) {
    const [u0, u1] = [c, c + 1].map(i => (2 * i) / cols - 1);
    for (let r = 0; r < rows; r++) {
      const [v0, v1] = [r / rows, (r + 1) / rows];
      quad([knot(u0, v0, 0), knot(u1, v0, 0), knot(u1, v1, 0), knot(u0, v1, 0)]);
    }
    // The hem along its end.
    const v = 1 - hem / len;
    quad([knot(u0, v, up, HEM), knot(u1, v, up, HEM), knot(u1, 1, up, HEM), knot(u0, 1, up, HEM)]);
  }
  // The hem down its sides.
  const e = 1 - (2 * hem) / w;
  for (const s of [-1, 1]) {
    for (let r = 0; r < rows; r++) {
      const [v0, v1] = [r / rows, (r + 1) / rows];
      quad([
        knot(s * e, v0, up, HEM),
        knot(s, v0, up, HEM),
        knot(s, v1, up, HEM),
        knot(s * e, v1, up, HEM),
      ]);
    }
  }
  return Float64Array.from(out);
};
const made = [0, 1, 2].map(sewn);

/** Appends the tabard for the build `b`'s pelvis at `at` (settle() first), in `color` or its own cloth. */
export const tabard = (
  out: Out,
  at: Vec3,
  b: number,
  color: number[] = TABARD_CLOTH,
  level: number,
) => {
  const { w: wide, len, off, wrap } = TABARD;
  const [cr, cg, cb] = color;
  const waist = HIPS.waist[b];
  const rows = TABARD.rows[level];
  hang(0, HIPS.y, -(waist[1] + off), 0, -1, rows, len, 0.02, off, off, wide / 2, 0);
  const K = made[level];
  let w = out.length;
  const a = room(out, (K.length / KNOT) * STRIDE);
  const piece = len / rows;
  for (let i = 0; i < K.length; i += KNOT) {
    const f = Math.min(K[i + 1] / piece, rows - 1e-6);
    const k = Math.floor(f) * 3;
    // Along the piece it lies on, and out of it: across is the body's.
    let tx = CHAIN[k + 3] - CHAIN[k];
    let ty = CHAIN[k + 4] - CHAIN[k + 1];
    let tz = CHAIN[k + 5] - CHAIN[k + 2];
    const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    const e = (f - k / 3) * tl;
    // Its top bent round the waist, under the belt; flat from `wrap` down.
    const h =
      K[i + 2] -
      waist[1] *
        (1 - Math.sqrt(1 - (K[i] * K[i]) / (waist[0] * waist[0]))) *
        (1 - ease(span(K[i + 1], 0, wrap)));
    spin(
      CHAIN[k] + tx * e + K[i],
      CHAIN[k + 1] + ty * e - tz * h,
      CHAIN[k + 2] + tz * e + ty * h,
      1,
    );
    a[w] = at[0] + V[0];
    a[w + 1] = at[1] + V[1];
    a[w + 2] = at[2] + V[2];
    // The normal: across (1, 0, 0) by the piece's way, leaning on the folds.
    const nx = K[i + 3];
    const nl = Math.sqrt(nx * nx + tz * tz + ty * ty) || 1;
    spin(nx / nl, -tz / nl, ty / nl, 1);
    a[w + 3] = V[0];
    a[w + 4] = V[1];
    a[w + 5] = V[2];
    const sh = K[i + 4];
    a[w + 6] = cr * sh;
    a[w + 7] = cg * sh;
    a[w + 8] = -1;
    a[w + 9] = cb * sh;
    w += STRIDE;
  }
  out.length = w;
};
