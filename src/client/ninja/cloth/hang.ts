// How the ninja's cloth hangs from under his belt (tabard.ts, panels.ts): chains by the world's down
// from the pelvis, kept out of the hips and the legs, so a thigh that comes up lifts it. Taken out of
// sash.ts unchanged (the user, 2026-11-24). Written with no allocation: every frame.
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';
import type { Quat } from '../../rig';
import { FAST, HIPS } from '../data/sash';

/** The legs' four capsules in the pelvis' frame: two ends, two radii, eight numbers each. */
const CAPS = new Float64Array(32);
const LEGS = [
  [J.THIGH_L, J.SHIN_L],
  [J.SHIN_L, J.FOOT_L],
  [J.THIGH_R, J.SHIN_R],
  [J.SHIN_R, J.FOOT_R],
];
const sm = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * How far the point (x, y, z) of the pelvis' frame has to go along the level direction (ux, uz) to
 * be `m` clear of the body: the trunk from the waist to the hips, then the legs.
 */
const clear = (x: number, y: number, z: number, ux: number, uz: number, m: number) => {
  let s = 0;
  const waist = HIPS.waist[ENV[4]];
  const hips = HIPS.hips[ENV[4]];
  const dy = HIPS.y - y;
  if (dy < HIPS.end) {
    const k = sm(0, HIPS.drop, dy);
    // Out of the body's end under the hips over a few centimetres: no step there.
    const e = m - 0.06 * sm(HIPS.end - 0.05, HIPS.end, dy);
    const d = uz > 0 ? 2 : 1;
    const w = waist[0] + (hips[0] - waist[0]) * k + e;
    const h = waist[d] + (hips[d] - waist[d]) * k + e;
    // The ellipse as a circle: the half chord from the point along the direction.
    const a = (ux * ux) / (w * w) + (uz * uz) / (h * h);
    const b = (x * ux) / (w * w) + (z * uz) / (h * h);
    const c = (x * x) / (w * w) + (z * z) / (h * h) - 1;
    if (c < 0) {
      s = (Math.sqrt(b * b - a * c) - b) / a;
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 32; i += 8) {
      const px = x + s * ux - CAPS[i];
      const py = y - CAPS[i + 1];
      const pz = z + s * uz - CAPS[i + 2];
      const ex = CAPS[i + 3] - CAPS[i];
      const ey = CAPS[i + 4] - CAPS[i + 1];
      const ez = CAPS[i + 5] - CAPS[i + 2];
      const t = Math.min(
        Math.max((px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez || 1), 0),
        1,
      );
      const r = CAPS[i + 6] + (CAPS[i + 7] - CAPS[i + 6]) * t + m;
      const wx = px - ex * t;
      const wy = py - ey * t;
      const wz = pz - ez * t;
      const far = wx * wx + wy * wy + wz * wz - r * r;
      if (far < 0) {
        const wu = wx * ux + wz * uz;
        s += -wu + Math.sqrt(wu * wu - far);
      }
    }
  }
  return s;
};

/** A hung column's points in the pelvis' frame, three numbers each: the most a chain has, and one more. */
export const CHAIN = new Float64Array(3 * 16);
/** The world's down in the pelvis' frame, the build (4), the pose's clock (6) and how much the cloth trails, back along the pelvis' z (7). */
const ENV = new Float64Array(8);

/**
 * Hangs a chain of `n` pieces, `len` long in all, from (x, y, z) of the pelvis' frame into CHAIN:
 * each piece goes down (ENV), `flare` out along the level direction (ux, uz), trails behind him and
 * wavers on its phase `ph`; then it is put clear of the body (by `m0` at its top, `m` lower, `hem` at its end) along that direction, at each of
 * the places `half` either side of it across (the tabard is as wide as a thigh).
 */
export const hang = (
  x: number,
  y: number,
  z: number,
  ux: number,
  uz: number,
  n: number,
  len: number,
  flare: number,
  m0: number,
  m: number,
  half: number,
  ph: number,
  hem = m,
) => {
  const fly = ENV[7];
  const l = len / n;
  CHAIN[0] = x;
  CHAIN[1] = y;
  CHAIN[2] = z;
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const wave = (0.02 + 0.1 * fly) * k * Math.sin(ENV[6] * (2.1 + 7 * fly) - i * 0.9 + ph);
    let dx = ENV[0] + ux * (flare + wave);
    let dy = ENV[1];
    let dz = ENV[2] + uz * (flare + wave) + fly * 0.3;
    const o = i * 3;
    let px = 0;
    let py = 0;
    let pz = 0;
    // Out of the body, back to the piece's length, and out again: a raised thigh lifts it.
    for (let pass = 0; pass < 2; pass++) {
      const dl = l / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
      px = CHAIN[o - 3] + dx * dl;
      py = CHAIN[o - 2] + dy * dl;
      pz = CHAIN[o - 1] + dz * dl;
      // Close to the body under the sash, `m` clear of it from under its bottom.
      const mi = m0 + (m - m0) * sm(0.01, 0.05, y - py) + (hem - m) * k * k;
      let s = clear(px, py, pz, ux, uz, mi);
      if (half) {
        s = Math.max(
          s,
          clear(px - uz * half, py, pz + ux * half, ux, uz, mi),
          clear(px + uz * half, py, pz - ux * half, ux, uz, mi),
        );
      }
      px += ux * s;
      pz += uz * s;
      dx = px - CHAIN[o - 3];
      dy = py - CHAIN[o - 2];
      dz = pz - CHAIN[o - 1];
    }
    CHAIN[o] = px;
    CHAIN[o + 1] = py;
    CHAIN[o + 2] = pz;
  }
};

/** Turns (x, y, z) by the quaternion in Q (or back, by its inverse, with `s` -1) into V. */
const Q = new Float64Array(4);
export const V = new Float64Array(3);
export const spin = (x: number, y: number, z: number, s: number) => {
  const qx = Q[0] * s;
  const qy = Q[1] * s;
  const qz = Q[2] * s;
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  V[0] = x + Q[3] * tx + qy * tz - qz * ty;
  V[1] = y + Q[3] * ty + qz * tx - qx * tz;
  V[2] = z + Q[3] * tz + qx * ty - qy * tx;
};

/**
 * Takes the pose `s` of the build `b` for the frame's cloth: the legs, the world's down and the way
 * back in the pelvis' frame, at the clock `t` (s) of a runner going at `speed` (m/s).
 */
export const settle = (s: { pos: Vec3[]; rot: Quat[] }, b: number, t: number, speed: number) => {
  const at = s.pos[J.PELVIS];
  const q = s.rot[J.PELVIS];
  Q.set(q);
  // The legs, the world's down and the way back in the pelvis' frame.
  for (let i = 0; i < 4; i++) {
    // A thigh, then its shin.
    const r = i & 1 ? HIPS.shin : HIPS.thigh;
    for (let e = 0; e < 2; e++) {
      const p = s.pos[LEGS[i][e]];
      spin(p[0] - at[0], p[1] - at[1], p[2] - at[2], -1);
      CAPS.set(V, i * 8 + e * 3);
      CAPS[i * 8 + 6 + e] = r[e];
    }
  }
  spin(0, -1, 0, -1);
  // Mostly the world's down, a share of the body's own: lying down it does not stand on end.
  ENV[0] = V[0] * 0.8;
  ENV[1] = V[1] * 0.8 - 0.2;
  ENV[2] = V[2] * 0.8;
  ENV[4] = b;
  ENV[6] = t;
  ENV[7] = Math.min(speed / FAST, 1);
};
