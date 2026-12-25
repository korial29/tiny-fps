// What his claws drink (docs/JARL.md "Flurry"): red streaks out of the red he cut into his chest, over
// FEED.takes, as his bar goes up.
import { hash } from '../../../shared/maths/hash';
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { POINT, point } from '../storm/write';
import { FEED } from './data';
import type { Fed } from './track';

export const STREAK_POINTS = FEED.n * FEED.steps * 6;
/** The longest it is drawn. */
const LIFE = FEED.takes + FEED.n * FEED.late;

const P = [0, 0, 0];
const rgb = [0, 0, 0];
/** `P`: `u` of the way from the red to `to`, for the streak whose swing is (sx, sy, sz). */
const along = (f: Fed, to: Vec3, u: number, sx: number, sy: number, sz: number): void => {
  const out = 4 * u * (1 - u);
  P[0] = f.x + (to[0] - f.x) * u + sx * out;
  P[1] = f.y + (to[1] - f.y) * u + sy * out;
  P[2] = f.z + (to[2] - f.z) * u + sz * out;
};

/** Appends the streaks of `f` into his chest, at `to` now, seen from `eye`: nothing once they are in. */
export const drawStreak = (out: Out, f: Fed, to: Vec3, eye: Vec3, now: number): void => {
  const age = now - f.at;
  if (age < 0 || age >= LIFE) {
    return;
  }
  const a = room(out, STREAK_POINTS * POINT);
  let w = out.length;
  const [dx, dz] = [to[0] - f.x, to[2] - f.z];
  const d = Math.hypot(dx, dz) || 1;
  for (let j = 0; j < FEED.n; j++) {
    const t = (age - j * FEED.late) / FEED.takes;
    if (t <= 0 || t >= 1) {
      continue;
    }
    // It leaves slowly and is drawn in: its head runs to him, then its tail.
    const head = Math.min(1, t * t * (1 + FEED.tail) + 0.12);
    const tail = Math.max(0, t * t * (1 + FEED.tail) - FEED.tail);
    const side = (j - (FEED.n - 1) / 2) * FEED.swing * (0.7 + 0.6 * hash(j, f.n, 74));
    const [sx, sy, sz] = [(-dz / d) * side, 0.25 + 0.3 * hash(j, f.n, 75), (dx / d) * side];
    let [px, py, pz, pw] = [0, 0, 0, 0];
    let [nx, ny, nz] = [0, 0, 0];
    for (let i = 0; i <= FEED.steps; i++) {
      const u = i / FEED.steps;
      along(f, to, tail + (head - tail) * u, sx, sy, sz);
      const [x, y, z] = P;
      const [ex, ey, ez] = [x - eye[0], y - eye[1], z - eye[2]];
      const far = Math.hypot(ex, ey, ez) || 1;
      const wide = Math.max(FEED.half, FLOOR.k * far) * Math.sin(Math.PI * (0.06 + 0.8 * u));
      if (i) {
        // Across the way it goes and the eye's.
        const [gx, gy, gz] = [x - px, y - py, z - pz];
        const [cx, cy, cz] = [gy * ez - gz * ey, gz * ex - gx * ez, gx * ey - gy * ex];
        const c = Math.hypot(cx, cy, cz) || 1;
        const [qx, qy, qz] = [cx / c, cy / c, cz / c];
        if (i === 1) {
          [nx, ny, nz] = [qx, qy, qz];
        }
        for (let k = 0; k < 3; k++) {
          rgb[k] = FEED.end[k] + (FEED.head[k] - FEED.end[k]) * u;
        }
        w = point(a, w, px - nx * pw, py - ny * pw, pz - nz * pw, rgb);
        w = point(a, w, px + nx * pw, py + ny * pw, pz + nz * pw, rgb);
        w = point(a, w, x + qx * wide, y + qy * wide, z + qz * wide, rgb);
        w = point(a, w, px - nx * pw, py - ny * pw, pz - nz * pw, rgb);
        w = point(a, w, x + qx * wide, y + qy * wide, z + qz * wide, rgb);
        w = point(a, w, x - qx * wide, y - qy * wide, z - qz * wide, rgb);
        [nx, ny, nz] = [qx, qy, qz];
      }
      [px, py, pz, pw] = [x, y, z, wide];
    }
  }
  out.length = w;
};
