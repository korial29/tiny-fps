// Seraphfall's slabs (docs/SERAPH.md): the floors a runner walks on that are not feathers (bone,
// iron, gold). The top and the ledge round it are the box's; under the ledge the flanks tuck in and
// the underside hangs as a keel, deepest at the middle: nothing reads as a plank.
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { blend, clamp, noise, rbox, tone } from './mesh';

export type SlabLook = {
  /** The face's colour, the worn edge's and the underside's. */
  rgb: number[];
  edge: number[];
  under: number[];
  /** How deep the keel hangs under the box, metres. */
  keel: number;
  /** How much the mottle changes the tone, and its grain (cells a metre). */
  mottle?: number;
  grain?: number;
  layer?: number;
};

/** How far under its top a slab is the box's: the ledge a hand takes. */
export const LEDGE = 0.45;

/** The slab over the box of `p`. */
export const slab = (o: number[], p: Piece, look: SlabLook) => {
  const { min: lo, max: hi } = p;
  const { mottle = 0.18, grain = 0.45 } = look;
  const mid = lo.map((v, i) => (v + hi[i]) / 2);
  const half = lo.map((v, i) => (hi[i] - v) / 2);
  const deep = hi[1] - lo[1] - LEDGE;
  // The keel runs along the slab's length.
  const [a, b] = half[0] > half[2] ? [0, 2] : [2, 0];
  const cut = (size: number) => Math.max(1, Math.min(10, Math.round(size / 4)));
  rbox(o, lo, hi, {
    seg: [cut(half[0] * 2), 1, cut(half[2] * 2)],
    layer: look.layer,
    paint: (q, edge, d) => {
      const m = 1 - mottle + mottle * (noise(q, grain) + noise(q, grain * 3.1));
      return tone(d[1] < 0 ? look.under : blend(look.rgb, look.edge, edge * 0.7), m);
    },
    warp: (q): Vec3 => {
      const v = clamp((hi[1] - LEDGE - q[1]) / deep);
      if (!v) {
        return q;
      }
      const [fa, fb] = [(q[a] - mid[a]) / half[a], (q[b] - mid[b]) / half[b]];
      const out: Vec3 = [q[0], q[1], q[2]];
      out[b] = mid[b] + (q[b] - mid[b]) * (1 - 0.22 * v * v);
      out[a] = mid[a] + (q[a] - mid[a]) * (1 - (0.1 * v * v) / Math.max(1, half[a] / 4));
      out[1] -= look.keel * v * (1 - fb * fb) * (1 - fa ** 4) ** 0.5;
      return out;
    },
  });
};
