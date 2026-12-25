// A bolt about to fall, on the floor: the disc of the rule's radius (BOLT_R) that fills from its middle,
// full as the bolt falls, and the tongues of lightning on its rim, seen from across the hall.
import { BOLT_R, WARN } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import { hash } from '../../../shared/maths/hash';
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Floats, Out } from '../../verts';
import { MARK, SIDES, TONGUES } from './data';
import { POINT, band, circle, fan, point } from './write';

const ROUND = circle(SIDES);

/** The vertices of a mark: two discs, the fill's front, the rim, and six triangles a tongue. */
export const MARK_POINTS = SIDES * (3 + 3 + 6 + 6) + TONGUES.n * 18;

/** The fill's colours as it turns hot: written over for each mark. */
const [fill, front] = [
  [0, 0, 0],
  [0, 0, 0],
];

/** Writes a tongue from its foot by its kink to its tip, (sx, sz) its half width at the foot. */
const tongue = (
  a: Floats,
  w: number,
  fx: number,
  fy: number,
  fz: number,
  mx: number,
  my: number,
  mz: number,
  tx: number,
  ty: number,
  tz: number,
  sx: number,
  sz: number,
  rgb: readonly number[],
  tip: readonly number[],
): number => {
  const [kx, kz] = [sx * 0.7, sz * 0.7];
  w = point(a, w, fx - sx, fy, fz - sz, rgb);
  w = point(a, w, fx + sx, fy, fz + sz, rgb);
  w = point(a, w, mx + kx, my, mz + kz, rgb);
  w = point(a, w, fx - sx, fy, fz - sz, rgb);
  w = point(a, w, mx + kx, my, mz + kz, rgb);
  w = point(a, w, mx - kx, my, mz - kz, rgb);
  w = point(a, w, mx - kx, my, mz - kz, rgb);
  w = point(a, w, mx + kx, my, mz + kz, rgb);
  return point(a, w, tx, ty, tz, tip);
};

/** Appends the mark at (x, y, z), `k` of its time run (0 to 1), seen from `eye` at the time `now` (s). */
export const drawMark = (
  out: Out,
  x: number,
  y: number,
  z: number,
  k: number,
  eye: Vec3,
  now: number,
): void => {
  const a = room(out, MARK_POINTS * POINT);
  let w = out.length;
  const base = y + MARK.lift + MARK.stack * k;
  const hot = Math.max(0, 1 - ((1 - k) * WARN) / TICK_HZ / MARK.last);
  for (let i = 0; i < 3; i++) {
    fill[i] = MARK.fill[i] + (MARK.hot[i] - MARK.fill[i]) * hot;
    front[i] = MARK.front[i] + (MARK.hot[i] - MARK.front[i]) * hot;
  }
  const r = (BOLT_R - MARK.rim) * k;
  w = fan(a, w, ROUND, x, base, z, BOLT_R, MARK.base);
  w = fan(a, w, ROUND, x, base + MARK.step, z, r * (1 - MARK.edge), fill);
  w = band(a, w, ROUND, x, base + MARK.step, z, r * (1 - MARK.edge), r, fill, front);
  w = band(
    a,
    w,
    ROUND,
    x,
    base + 2 * MARK.step,
    z,
    BOLT_R - MARK.rim,
    BOLT_R,
    MARK.ring,
    MARK.ring,
  );
  // The tongues turn to the eye as one, at least one of the pixel mode's pixels wide (beams/floor.ts).
  const [dx, dz] = [x - eye[0], z - eye[2]];
  const d = Math.hypot(dx, dz) || 1;
  const wide = Math.max(TONGUES.w, FLOOR.k * d);
  const [sx, sz] = [(-dz / d) * wide, (dx / d) * wide];
  const grown = Math.min(TONGUES.far, Math.max(1, d / TONGUES.from));
  const halo = 1 + ((TONGUES.halo - 1) * (grown - 1)) / (TONGUES.far - 1);
  const h = (TONGUES.h[0] + (TONGUES.h[1] - TONGUES.h[0]) * k) * grown;
  const seed = Math.round(x * 100) ^ Math.round(z * 100);
  for (let j = 0; j < TONGUES.n; j++) {
    const own = hash(j, seed, 41);
    const at = ((j + 0.6 * own) * 2 * Math.PI) / TONGUES.n;
    const lean = Math.sin(now * TONGUES.rate * (0.7 + 0.6 * own) + own * 40) * TONGUES.sway;
    const [fx, fz] = [x + Math.cos(at) * (BOLT_R - 0.06), z + Math.sin(at) * (BOLT_R - 0.06)];
    const tall = h * (0.7 + 0.5 * hash(j, seed, 42));
    // The kink goes one way and the tip the other: a small bolt, not a blade of grass.
    const side = (own < 0.5 ? -1 : 1) * TONGUES.sway + lean;
    const [mx, mz, my] = [fx + (sx / wide) * side, fz + (sz / wide) * side, base + tall * 0.55];
    const [tx, tz] = [fx - (sx / wide) * side * 0.8, fz - (sz / wide) * side * 0.8];
    const top = base + tall;
    // Its halo a hand behind it, seen from the eye.
    const [bx, bz] = [(dx / d) * 0.05, (dz / d) * 0.05];
    const [hx, hz] = [sx * halo, sz * halo];
    w = tongue(
      a,
      w,
      fx + bx,
      base,
      fz + bz,
      mx + bx,
      my,
      mz + bz,
      tx + bx,
      top + wide * 2,
      tz + bz,
      hx,
      hz,
      TONGUES.glow,
      TONGUES.glow,
    );
    w = tongue(a, w, fx, base, fz, mx, my, mz, tx, top, tz, sx, sz, TONGUES.rgb, MARK.hot);
  }
  out.length = w;
};
