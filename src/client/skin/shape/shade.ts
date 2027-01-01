import { JOINT as J } from '../../rig';
import { KIND, EYE as EYE_AT, MOUTH_X, lipLine } from '../../face/features';
import { NECK_Y, fem, jaw, bell, step, clamp } from '../head';
import { sex } from '../traits';
import { lipPaint } from '../lips';
import { LIP_SHADE } from '../data/lips';
import { lines } from './lines';
import type { Slices } from '../../shape/slices';
import type { Shape } from './types';

/** Puts the smooth normals in `v` and returns the baked occlusion, a float per vertex. */
export function* shade(s: Shape): Slices<Float32Array> {
  const { tier, v, j, w, t, g } = s;
  /** Smooth normals of the positions P (`st` floats a vertex): the area-weighted mean of the triangles around a vertex. */
  const normals = (P: ArrayLike<number>, st: number) => {
    const out = new Float32Array(w.length * 3);
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, d] = [t[i], t[i + 1], t[i + 2]];
      const e = [0, 1, 2].map(r => [P[b * st + r] - P[a * st + r], P[d * st + r] - P[a * st + r]]);
      const f = [
        e[1][0] * e[2][1] - e[2][0] * e[1][1],
        e[2][0] * e[0][1] - e[0][0] * e[2][1],
        e[0][0] * e[1][1] - e[1][0] * e[0][1],
      ];
      for (const k of [a, b, d]) {
        for (let r = 0; r < 3; r++) {
          out[k * 3 + r] += f[r];
        }
      }
    }
    for (let k = 0; k < out.length; k += 3) {
      const l = Math.hypot(out[k], out[k + 1], out[k + 2]) || 1;
      for (let r = 0; r < 3; r++) {
        out[k + r] /= l;
      }
    }
    return out;
  };
  normals(v, 6).forEach((f, i) => (v[((i / 3) | 0) * 6 + 3 + (i % 3)] = f));
  yield;
  // Occlusion, baked in the rest pose so the arms stand off the chest: the torso's sides in the
  // shadow of the upper arms hanging by them, the insides of the sleeves and the armpits in the
  // torso's. Each occluder shades a vertex by the cosine toward its closest point and by how near
  // its surface is.
  const ARMS: number[] = [J.ARM_L, J.FOREARM_L, J.HAND_L, J.ARM_R, J.FOREARM_R, J.HAND_R];
  const o = new Float32Array(w.length);
  for (let i = 0; i < w.length; i++) {
    const [x, y, z, nx, ny, nz] = v.slice(i * 6, i * 6 + 6);
    const arm = +ARMS.includes(j[2 * i]) * (1 - w[i]) + +ARMS.includes(j[2 * i + 1]) * w[i];
    const at = (lo: number, hi: number) => Math.min(Math.max(y, lo), hi);
    // The torso, an elliptic cylinder from the waist to the armpits; the upper arm, a capsule.
    // The torso's fades out under the elbow: the hands swing far from it.
    const [cx, cy, cz, r, k, reach] =
      arm > 0.5
        ? [0, at(1.05, 1.33), 0, 0.152, 0.152 / 0.12, 0.15 * clamp((y - 0.97) / 0.1)]
        : [Math.sign(x) * 0.212, at(1.08, 1.3), 0, 0.044, 1, 0.1];
    const d = [cx - x, cy - y, (cz - z) * k];
    const l = Math.hypot(...d);
    // Half the sphere still shades a vertex turned a little away from its centre.
    const cos = clamp(((nx * d[0] + ny * d[1] + nz * d[2]) / l + 0.6) / 1.6);
    // Gone some centimetres off its surface, so the rest of the body keeps the palette's colours.
    o[i] = reach ? 1 - 0.9 * cos * clamp((r + reach - l) / reach) ** 0.8 : 1;
  }
  yield;
  // The face's own shadows, which no light of the game is fine enough to cast: the sockets, under
  // the nose, under the lower lip, under the jaw; the upper lids' under the brow.
  const [dark, under, over] = sex(fem).underJaw;
  for (let i = 0; i < w.length; i++) {
    const [x, y, z] = v.slice(i * 6, i * 6 + 3);
    const ax = Math.abs(x);
    // The socket's shade, on the skin round the eye and on the lids alike, so a lid is not a
    // paler plate in it; and the upper lid's crease, the brow's shadow over it.
    const eye =
      0.3 * Math.exp(-(((ax - EYE_AT[0]) / 0.021) ** 2) - ((y - EYE_AT[1] - 0.002) / 0.012) ** 2) +
      0.16 * bell(ax - EYE_AT[0] - 0.002, 0.013) * bell(y - EYE_AT[1] - 0.0145, 0.0025);
    if (g[i] == KIND.HEAD && tier > 0 && z < 0) {
      const aq = Math.atan2(ax, -z);
      o[i] *=
        1 -
        eye -
        0.16 * bell(x, 0.013) * bell(y - 1.6475, 0.0045) -
        0.1 * bell(x, 0.015) * bell(y - lipLine(ax) + 0.0135, 0.004) -
        // The upper lip, which faces down, and the corners, set in.
        LIP_SHADE[0] * lipPaint(ax, y - lipLine(ax), sex(fem)) * +(y > lipLine(ax)) -
        LIP_SHADE[1] * bell(ax - MOUTH_X - 0.002, 0.006) * bell(y - lipLine(ax) + 0.0006, 0.0024) -
        (tier > 1 ? dark : 0.1) *
          (1 - step(under, over, y - jaw(aq)[0])) *
          clamp((y - NECK_Y) / 0.02) *
          // Under the jaw's front, to nothing up its back edge (which rises steeply across the
          // columns: they stepped it) and none behind it, where the head goes on into the neck.
          clamp((1.45 + 0.3 * fem - aq) / 0.35);
      // A line's lit edge (lines() a little over 1) brightens a shaded face, but no shade passes 1.
      o[i] = Math.min(o[i] * lines(x, y, aq, tier), 1);
    } else if (g[i] == KIND.LID_U || g[i] == KIND.LID_L) {
      // As dark as the skin it comes out of, the upper one darker up into its crease.
      o[i] *= 1 - eye;
    } else if (g[i] == KIND.TEETH) {
      // In the mouth, out of the light.
      o[i] *= 0.8;
    }
  }
  return o;
}
