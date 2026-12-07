import { place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { mesh } from '../../render/store';
import type { Pieces } from '../../render/store';
import type { Quat } from '../../rig';
import { harpoonParts } from './parts';
import { HARPOON_BACK, HARPOON_GONE, HARPOON_RACK } from './constants';

/** Slide and stock travel in opposite directions as the compact back-mounted rifle opens. */
/** The turn that carries the model's x, y and z onto `right`, `up` and backward (-`forward`). */
export const quatOf = ([r, u, f]: Vec3[]): Quat => {
  // The turn's matrix by columns: right, up and back.
  const [m00, m10, m20] = r;
  const [m01, m11, m21] = u;
  const [m02, m12, m22] = [-f[0], -f[1], -f[2]];
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  }
  if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  }
  if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
  return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
};

/**
 * Slide and stock travel in opposite directions as the compact back-mounted rifle opens. With
 * `pieces`, its shell, slide and stock are kept on the GPU (store.ts) and only placed, so their
 * brushed metal lies on their rest place; the bolt, shortened as it folds, stays in `out`.
 */
export const drawHarpoon = (
  out: Out,
  lod: 0 | 1 | 2,
  at: Vec3,
  axes: Vec3[],
  scale: number,
  open: number,
  loaded = true,
  /** 0 as the reload starts to 1: the next bolt slides forward from behind the stock into its seat. */
  feed = 1,
  pieces?: Pieces,
  /** How far (m, unscaled) the bolt just fired has flown out of the muzzle; drawn under HARPOON_GONE. */
  fired = HARPOON_GONE,
) => {
  const parts = harpoonParts(lod);
  const retracted = (1 - open) * scale;
  const q = pieces && quatOf(axes);
  const put = (name: 'body' | 'stock' | 'slide', forward: number) => {
    if (pieces && q) {
      const m = mesh(`harpoon ${lod} ${name}`, o => o.push(...parts[name]));
      const t = at.map((v, i) => v + axes[2][i] * forward) as Vec3;
      pieces.push({ m, q, t, k: scale });
    } else {
      place(out, parts[name], at, axes, [0, 0, forward], scale);
    }
  };
  put('body', 0);
  put('stock', 0.13 * retracted);
  put('slide', -0.4 * retracted);
  if (loaded && feed > 0) {
    // The next bolt comes in from behind the stock, most of a bolt's length back, and seats.
    const back = HARPOON_BACK * (1 - feed) ** 2 * scale;
    place(out, parts.bolt, at, axes, [0, 0, -back], [scale, scale, scale - retracted / 3]);
  }
  if (fired < HARPOON_GONE) {
    // The bolt just fired, seen to leave the tube forward before the ball takes over.
    place(out, parts.bolt, at, axes, [0, 0, fired * scale], scale);
  }
};

/**
 * The next bolt's slide into its seat at `swap` of the harpoon's reload (swapOf(), 0 to 1; -1 none):
 * absent for the first 35 % (the tube empty after the shot), then eased in by 55 % (a quick slide,
 * the user, 2026-11-25), seated after.
 */
export const harpoonFeed = (swap: number): number => {
  if (swap < 0) {
    return 1;
  }
  const t = Math.min(1, Math.max(0, (swap - HARPOON_RACK) / 0.2));
  return t * t * (3 - 2 * t);
};

export const hunterHarpoon = (lod: 0 | 1 | 2): number[] => {
  const { body, stock, slide, bolt } = harpoonParts(lod);
  return body.concat(stock, slide, bolt);
};
