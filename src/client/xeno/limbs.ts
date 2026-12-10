import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { XENO_FORE, XENO_SHIN } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { smooth } from './common';
import { CORD, SINEW, strand, tubed, windows } from './body';
import { ELBOW_SPUR, HEEL_SPUR, HEEL_SPUR_AT, HEEL_SPUR_WAY, TENDON } from './data/limbs';
import { DIM } from './data/body';
import { CHITIN_X, SIDES } from './data/common';

/**
 * strand(), its curve rounded (the user, 2026-11-17: the feet less angular): close, three more
 * rings between each two points on a smooth curve through them (smooth()), their radii between.
 */
export const rounded =
  (lod: number): typeof strand =>
  (out, at, q, pts, radii, ...rest) => {
    if (lod < 2 || pts.length < 3) {
      return strand(out, at, q, pts, radii, ...rest);
    }
    const fine = smooth(pts, (i, u) => radii[i] + ((radii[i + 1] ?? radii[i]) - radii[i]) * u);
    strand(
      out,
      at,
      q,
      fine.map(([p]) => p),
      fine.map(([, r]) => r),
      ...rest,
    );
  };
/**
 * Its collarbones on the chest joint (the user, 2026-11-15: standing out, an exoskeleton), in the
 * ribs' chitin: from the notch over the breastbone forward and out, then back to a knob over each
 * shoulder.
 */
export const clavicles = (out: Out, at: Vec3, q: Quat, lod: number) => {
  // Sunk in the skin and close under the neck (the user, 2026-11-15: more a part of its body): a
  // ridge under it, rising out of it at the notch and going back into it at the shoulder.
  for (const s of [-1, 1]) {
    strand(
      out,
      at,
      q,
      (
        [
          [0.02, 0.208, -0.07],
          [0.036, 0.212, -0.08],
          [0.064, 0.217, -0.083],
          [0.097, 0.222, -0.072],
          [0.122, 0.225, -0.056],
          [0.14, 0.224, -0.04],
        ] as Vec3[]
      ).map(([x, y, z]): Vec3 => [s * x, y - 0.003, z + 0.004]),
      // Thinner and deeper: a rod lying on the shoulder, it read as a pipe.
      // Ending under the deltoid's inner edge (2026-12-10: its end, 0.166 out, came out of the
      // ball's front as a pin; deltoid.ts).
      [0.003, 0.006, 0.0085, 0.0085, 0.0075, 0.003],
      SIDES[1][lod],
      SINEW,
      -1,
      true,
      [0, 1, 0],
    );
  }
};

/** A spur of bone on a joint: from `base` along `dir` (in its frame), `len` long, `r` thick at its root. */
export const spur = (
  out: Out,
  at: Vec3,
  q: Quat,
  base: Vec3,
  dir: Vec3,
  len: number,
  r: number,
  n: number,
  hook = 0.016,
) => {
  const d = unit(dir);
  // The horns' taper and a curve down to the point: every spike of its body one family, in its
  // chitin (bone is for the claws and the teeth).
  const pts = Array.from({ length: 5 }, (_, i): Vec3 => {
    const k = i / 4;
    return [
      base[0] + d[0] * len * k,
      base[1] + d[1] * len * k - hook * k * k,
      base[2] + d[2] * len * k,
    ];
  });
  strand(
    out,
    at,
    q,
    pts,
    pts.map((_, i) => r * (1 - i / 4) ** 0.85 + 0.0008),
    n,
    CHITIN_X,
    -1,
    true,
    // Off the spike's way, so its rings never pinch.
    Math.abs(d[0]) > 0.7 ? [0, 1, 0] : [1, 0, 0],
  );
};

/** Its spurs: one out of the back of each elbow (a forearm joint), one out of the back of each ankle (a shin joint). */
export const elbow = (out: Out, at: Vec3, q: Quat, lod: number) => {
  spur(out, at, q, [0, -0.02, 0.03], [0, 0.45, 1], ELBOW_SPUR[0], ELBOW_SPUR[1], SIDES[1][lod]);
  // A striated tube down the back of the forearm (the user, 2026-11-16), out of the skin under the
  // spur and back into it over the wrist.
  if (lod) {
    tubed(
      out,
      at,
      q,
      // Along its own longer forearm (XENO_FORE, the user 2026-12-08).
      (
        [
          [0, -0.05, 0.036],
          [0, -0.08, 0.044],
          [0, -0.12, 0.044],
          [0, -0.16, 0.039],
          [0, -0.2, 0.033],
          [0, -0.22, 0.026],
        ] as Vec3[]
      ).map(([x, y, z]): Vec3 => [x, y * XENO_FORE, z]),
      [0.005, 0.0085, 0.009, 0.0085, 0.007, 0.004].map(r => r * TENDON),
      SIDES[0][lod],
      [1, 0, 0],
      DIM,
    );
  }
};
/**
 * A forearm's window (the user's picture, 2026-11-17: only on the forearm's visible face), on the
 * forearm joint of side `s` (1 the right): one down its outside, elbow to wrist (the man's 26 cm
 * times XENO_FORE, its own skeleton's, the user 2026-12-08), a little
 * sunk in the skin's rough shape so no gap shows (a little clipping is fine).
 */
export const forearm = (out: Out, at: Vec3, q: Quat, lod: number, s: number) =>
  windows(
    out,
    at,
    q,
    lod,
    [[-0.7, 0.14, 0.86, 0.014]],
    (t, a, off) => [
      s * (0.032 - 0.009 * t + off) * Math.cos(a),
      -0.26 * XENO_FORE * t,
      (0.036 - 0.009 * t + off) * Math.sin(a),
    ],
    0.034,
    DIM,
    CORD,
  );
// Longer, out of the back of the ankle (the user, 2026-12-08, after a reference sculpt: 0.09 before),
// lower on it since the tenth pass (HEEL_SPUR_AT).
export const heel = (out: Out, at: Vec3, q: Quat, lod: number) =>
  spur(
    out,
    at,
    q,
    [0, -HEEL_SPUR_AT[0] * XENO_SHIN, HEEL_SPUR_AT[1]],
    HEEL_SPUR_WAY,
    HEEL_SPUR[0],
    HEEL_SPUR[1],
    SIDES[1][lod],
  );
