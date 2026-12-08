import { TAU } from '../../shared/physics';
import { sheet } from '../helmet/maths';
import type { Spot } from '../helmet/maths';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, XENO_FORE, XENO_SHIN, turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { on, smooth } from './common';
import { CORD, SINEW, strand, tubed, windows } from './body';
import {
  CUFF_DEEP,
  CUFF_DOME,
  CUFF_MID,
  CUFF_RIM,
  CUFF_SIDES,
  CUFF_THICK,
  CUFF_WIDE,
  ELBOW_SPUR,
  HEEL_SPUR,
  HEEL_SPUR_AT,
  HEEL_SPUR_WAY,
  TENDON,
  TUBE_RIB,
  TUBE_TAPER,
  TUBE_WAY,
} from './data/limbs';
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
          [0.128, 0.225, -0.052],
          [0.15, 0.226, -0.032],
          [0.166, 0.226, -0.012],
        ] as Vec3[]
      ).map(([x, y, z]): Vec3 => [s * x, y - 0.003, z + 0.004]),
      // Thinner and deeper: a rod lying on the shoulder, it read as a pipe.
      [0.003, 0.006, 0.0085, 0.0085, 0.0085, 0.0075, 0.003],
      SIDES[1][lod],
      SINEW,
      -1,
      true,
      [0, 1, 0],
    );
  }
};

/**
 * Its dorsal tubes (the user, 2026-12-08, after a reference sculpt: four long ribbed tubes curving
 * up and back from the shoulder blades, no horns out to the side; pairs of curved horns out to the
 * side before): a pair on a joint, each from beside the spine back and up, curving up toward its
 * end, a little out, `len` long and `r` thick at its root, at `base` (the right one) in the joint's
 * frame; ribbed, near (a ring every other step thicker), and tapering to a blunt end.
 */
export const horns = (
  out: Out,
  at: Vec3,
  q: Quat,
  lod: number,
  base: Vec3,
  len: number,
  r: number,
) => {
  const n = lod ? 20 : 6;
  const [out_, up, back, bend] = TUBE_WAY;
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: n + 1 }, (_, i): Vec3 => {
      const t = i / n;
      return [
        s * (base[0] + len * out_ * t),
        base[1] + len * (up * t + bend * t * t),
        base[2] + len * (back * t - bend * 0.5 * t * t),
      ];
    });
    strand(
      out,
      at,
      q,
      pts,
      pts.map((_, i) => r * (1 - TUBE_TAPER * (i / n)) * (lod && i % 2 && i < n ? TUBE_RIB : 1)),
      SIDES[1][lod],
      CHITIN_X,
      -1,
      true,
      [1, 0, 0],
    );
  }
};
/** The two pairs of tubes: the joint, the root, the length and thickness, the upper ones longest. */
export const HORNS: [number, Vec3, number, number][] = [
  [J.CHEST, [0.055, 0.11, 0.095], 0.44, 0.022],
  [J.CHEST, [0.085, 0.02, 0.105], 0.36, 0.019],
];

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

/**
 * The disc at the top of its arm (the user, 2026-11-16: where the shoulder ends and the arm
 * begins), on the arm's swing (its joint without its twist, as the skin's top is), `s` 1 the right
 * arm: a full disc slanting through the shoulder, thin with a rounded rim and low domed faces,
 * its rim fading into the skin toward the armpit.
 */
export const cuff = (out: Out, at: Vec3, q: Quat, lod: number, s: number) => {
  if (!lod) {
    return;
  }
  const n = CUFF_SIDES[lod];
  // Set in the round of the shoulder at 45 degrees (the user, 2026-11-16): its plane through the
  // humerus' head, slanting from the armpit up over the point of the shoulder; `ax` square to it,
  // out and down, `e1` in it, out and up, `e2` front to back.
  const ax: Vec3 = [s * Math.SQRT1_2, -Math.SQRT1_2, 0];
  const e1: Vec3 = [s * Math.SQRT1_2, Math.SQRT1_2, 0];
  const e2: Vec3 = [0, 0, 1];
  // The shoulder's section in that plane: its middle, half width (along e1) and half depth.
  const [c, rx, rz]: [Vec3, number, number] = [[s * CUFF_MID, 0.0, 0.0], CUFF_WIDE, CUFF_DEEP];
  // Across it, out along `ax`: [offset, scale of the section]: a full disc, a low dome closing each face.
  const PROFILE = Array.from({ length: 13 }, (_, i) => {
    const a = (Math.PI * i) / 12;
    return [CUFF_THICK * Math.cos(a), CUFF_RIM * Math.sin(a) ** CUFF_DOME];
  });

  const R = (rx + rz) / 2;
  const rows = PROFILE.map(([h0, k0], i): Spot[] => {
    const [a, b] = [PROFILE[Math.max(i - 1, 0)], PROFILE[Math.min(i + 1, PROFILE.length - 1)]];
    const [dh, dk] = [b[0] - a[0], (b[1] - a[1]) * R];
    const l = Math.hypot(dh, dk) || 1;
    if (!k0) {
      const p: Vec3 = [0, 1, 2].map(x => c[x] + ax[x] * h0) as Vec3;
      return [[on(at, q, p), turn(q, h0 > 0 ? ax : (ax.map(v => -v) as Vec3))]];
    }
    return Array.from({ length: n }, (_, j): Spot => {
      const t = (j / n) * TAU;
      const [cs, sn] = [Math.cos(t), Math.sin(t)];
      // Down toward the armpit it fades back into the skin: there it cut through the chest.
      const v = Math.min(Math.max((-cs - 0.1) / 0.6, 0), 1);
      const fade = v * v * (3 - 2 * v);
      const k = k0 > 0.92 ? k0 + (0.92 - k0) * fade : k0;
      const h = h0 * (1 - fade);
      const p: Vec3 = [0, 1, 2].map(
        x => c[x] + e1[x] * rx * k * cs + e2[x] * rz * k * sn + ax[x] * h,
      ) as Vec3;
      const nr = unit([0, 1, 2].map(x => (e1[x] * cs) / rx + (e2[x] * sn) / rz) as Vec3);
      const m = unit([0, 1, 2].map(x => (nr[x] * dh - ax[x] * dk) / l) as Vec3);
      return [on(at, q, p), turn(q, m)];
    });
  });
  sheet(rows, CHITIN_X, -1, out);
};
