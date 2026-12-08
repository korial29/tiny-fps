// The xenomorph's plates of bone laid on its joints (the user, 2026-12-08, after a reference
// sculpt): a hood over each shoulder rising to a point behind it, a blade down the back of each
// forearm ending in a spur past the elbow, plates down the thighs and one over the front of the
// pelvis. Numbers in data/plates.ts.

import { sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, REST, XENO_FORE } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { SINEW, onThigh, strand } from './body';
import { CHITIN_X, SIDES } from './data/common';
import { KNEE_HOOK, KNEE_SPUR, KNEE_SPUR_AT, KNEE_SPUR_WAY } from './data/limbs';
import { spur } from './limbs';
import { THIGH } from './data/body';
import { LEG_X } from '../skin/lofts';
import { curve, eased, plate, square, tangent } from './plate';
import {
  BLADE,
  BLADE_CUP,
  BLADE_H,
  BLADE_W,
  HOOD,
  HOOD_CUP,
  HOOD_H,
  HOOD_TILT,
  HOOD_W,
  LOIN,
  LOIN_H,
  LOIN_W,
  THIGH_BANDS,
  THIGH_CORDS,
  THIGH_CORD_SINK,
  THIGH_BAND_SINK,
  THIGH_PLATES,
  THIGH_PLATE_CUP,
  THIGH_PLATE_H,
} from './data/plates';

/** Rows along a plate and points round it at each level of detail (far, near, own body, close). */
// Far, the hoods alone are drawn (soldier/xeno.ts; the blades are too thin to see), lean: the far
// body stays under 11 000 vertices.
const ROWS = [3, 12, 12, 18];
const ROUND = [4, 8, 8, 12];

/**
 * A shoulder's hood (HOOD) on the collarbone of side `s` (1 the right), round the shoulder's ball
 * at the end of it (the arm joint's rest place).
 */
export const hood = (out: Out, at: Vec3, q: Quat, lod: number, s: number) => {
  const ball = REST[J.ARM_R][0];
  const pts = HOOD.map(([x, y, z]): Vec3 => [s * (x + ball), y, z]);
  // Across its face out and down round the shoulder, the face looking out and up.
  const across: Vec3 = [s * Math.cos(HOOD_TILT), -Math.sin(HOOD_TILT), 0];
  const look: Vec3 = [s * Math.sin(HOOD_TILT), Math.cos(HOOD_TILT), 0];
  plate(
    out,
    at,
    q,
    t => {
      const way = tangent(pts, t);
      const u = square(way, across, look);
      const a = square(u, way, across);
      return [curve(pts, t), a, u, eased(HOOD_W, t), eased(HOOD_H, t), HOOD_CUP];
    },
    ROWS[lod],
    ROUND[lod] + (lod ? 4 : 1),
  );
};

/** BLADE down its own longer forearm (XENO_FORE, the user 2026-12-08), the spur past the elbow as it was. */
const LONG = BLADE.map(([x, y, z]): Vec3 => [x, y < 0 ? y * XENO_FORE : y, z]);

/** A forearm's blade (BLADE) on its forearm joint: the same on both sides, a fin down the middle of its back. */
export const blade = (out: Out, at: Vec3, q: Quat, lod: number) =>
  lod &&
  plate(
    out,
    at,
    q,
    t => {
      // A fin standing out of the back of the forearm: across its face backward, its face to the side.
      const way = tangent(LONG, t);
      const back = square(way, [1, 0, 0], [0, 0, 1]);
      return [curve(LONG, t), back, [1, 0, 0], eased(BLADE_W, t), eased(BLADE_H, t), BLADE_CUP];
    },
    ROWS[lod],
    ROUND[lod],
    SINEW,
  );

/** The thigh joint's rest height, metres: the man's pelvis less its offset (LEG_X's rings are at heights). */
const HIP_Y = REST[J.PELVIS][1] + REST[J.THIGH_R][1];
/**
 * A point of the thigh's skin itself (LEG_X's rings, between which it is drawn), `t` down the thigh
 * from the hip (0) to the knee (1), `a` round it from its front outward, `off` out from it, on side
 * `s`: what lies on it follows its swells (onThigh() is a smooth taper).
 */
const onSkin = (s: number, t: number, a: number, off: number): Vec3 => {
  const y = HIP_Y - THIGH * t;
  const rings = LEG_X.rings;
  const i = Math.max(
    rings.findIndex((r, k) => k > 0 && r[0] <= y),
    1,
  );
  const [p, n] = [rings[i - 1], rings[i]];
  const u = (p[0] - y) / (p[0] - n[0] || 1);
  const [cx, cz, hw, hd] = [1, 2, 3, 4].map(k => p[k] + (n[k] - p[k]) * u);
  // Over its muscles' lobes (LEG_LOBES).
  const k = LEG_X.bulge?.(y, a) ?? 1;
  return [
    s * (cx - REST[J.THIGH_R][0] + (hw * k + off) * Math.sin(a)),
    y - HIP_Y,
    // A ring's middle is ahead of the bone (lofts.ts), toward -z.
    -cz - (hd * k + off) * Math.cos(a),
  ];
};

/** The plates down a thigh (THIGH_PLATES), on the thigh joint of side `s` (-1 the left). */
export const thighPlates = (out: Out, at: Vec3, q: Quat, lod: number, s: number) => {
  for (const [a, t0, t1, w, lift] of THIGH_PLATES) {
    plate(
      out,
      at,
      q,
      k => {
        const t = t0 + (t1 - t0) * k;
        // Lying on the thigh, its point standing off it.
        const off = 0.004 + lift * k ** 3;
        const p = onThigh(s, t, a, off);
        const d = 0.01;
        const across = unit(sub(onThigh(s, t, a + d, off), onThigh(s, t, a - d, off)));
        const u = unit(sub(onThigh(s, t, a, off + d), p));
        // Widest a third of the way down, rounded at the top, a point at the bottom.
        const wide = w * Math.sin(Math.PI * k ** 0.75) ** 0.6;
        return [p, across, u, wide, THIGH_PLATE_H * (0.5 + wide / w / 2), THIGH_PLATE_CUP];
      },
      ROWS[lod],
      ROUND[lod],
    );
  }
  // The knee's spur, down out of its front (KNEE_SPUR).
  spur(
    out,
    at,
    q,
    KNEE_SPUR_AT,
    KNEE_SPUR_WAY,
    KNEE_SPUR[0],
    KNEE_SPUR[1],
    SIDES[1][lod],
    KNEE_HOOK,
  );
  if (!lod) {
    return;
  }
  // The muscle's ridges (THIGH_BANDS): half sunk in the skin, swelling to their middle.
  const n = ROWS[lod] / 2;
  for (const [a, t0, t1, r] of THIGH_BANDS) {
    const k = Array.from({ length: n + 1 }, (_, i) => i / n);
    const radii = k.map(u => r * Math.sin(Math.PI * u) ** 0.6);
    strand(
      out,
      at,
      q,
      k.map((u, i) => onSkin(s, t0 + (t1 - t0) * u, a, -radii[i] * THIGH_BAND_SINK)),
      radii,
      ROUND[lod],
      CHITIN_X,
    );
  }
  // Its sinews' cords (THIGH_CORDS), raised over the skin, tapering at both ends.
  for (const [a, t0, t1, r] of THIGH_CORDS) {
    const k = Array.from({ length: n + 1 }, (_, i) => i / n);
    const radii = k.map(u => r * Math.sin(Math.PI * u) ** 0.5);
    strand(
      out,
      at,
      q,
      k.map((u, i) => onSkin(s, t0 + (t1 - t0) * u, a, -radii[i] * THIGH_CORD_SINK)),
      radii,
      SIDES[0][lod],
      SINEW,
    );
  }
};

/** The plate over the front of the pelvis (LOIN), on the pelvis joint. */
export const loin = (out: Out, at: Vec3, q: Quat, lod: number) =>
  plate(
    out,
    at,
    q,
    t => {
      const way = tangent(LOIN, t);
      const u = square(way, [1, 0, 0], [0, 0, -1]);
      return [curve(LOIN, t), [1, 0, 0], u, eased(LOIN_W, t), eased(LOIN_H, t), 0.3];
    },
    ROWS[lod],
    ROUND[lod],
  );
