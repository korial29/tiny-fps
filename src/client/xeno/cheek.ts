// The bony folds on the xenomorph's cheeks, between its mouth and the ribbed tubes under its dome
// (2026-12-08, the user: head reshaped after a reference sculpt).
import { CHITIN } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { strand } from './body';
import { on } from './common';
import { faceZ } from './head';
import { FACE_X, HEAD_UP } from './data/head';
import { FOLDS, FOLD_STEPS } from './data/mouth';

/**
 * Its cheeks' folds on the head joint: FOLDS each side, ridges of its chitin laid on the cheek and bowed out of it,
 * thickest at their middles and sunk in at both ends. Not far.
 */
export const folds = (out: Out, head: Vec3, q: Quat, lod: number) => {
  const [K, n] = FOLD_STEPS[lod];
  if (!K) {
    return;
  }
  const at = on(head, q, [0, HEAD_UP, 0]);
  for (const s of [-1, 1]) {
    for (const [a, b, bow, r] of FOLDS) {
      const pts: Vec3[] = [];
      const radii: number[] = [];
      for (let i = 0; i <= K; i++) {
        const t = i / K;
        const k = Math.sin(Math.PI * t);
        const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        // On the face (faceZ() is its depth ahead, negative), bowed out of it.
        pts.push([s * x, y, faceZ(x, y) - r * 0.35 - bow * k]);
        radii.push(r * (0.35 + 0.65 * k ** 0.6));
      }
      strand(out, at, q, pts, radii, n, FACE_X, CHITIN, true, [0, 0, 1]);
    }
  }
};
