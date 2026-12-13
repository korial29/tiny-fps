// The trunk's skin under the xenomorph's ribs (ribs() in body.ts): where a rib's point lies on
// it, so the ribs wrap tight round the body as a carapace instead of standing off it.
import type { Vec3 } from '../mesh';
import { TRUNK_X } from '../skin/xeno';

/** The torso's own rings, up from its foot: the shoulders' ring at the split left out. */
const RINGS = TRUNK_X.rings.filter((r, i, a) => !(i && a[i - 1][0] == r[0]));

/**
 * The skin's ring at the man's rest height `h`: its middle's depth ahead, its half width and depth,
 * and its place along the trunk's chain of joints.
 */
export const trunkAt = (h: number) => {
  const k = Math.min(
    Math.max(
      RINGS.findIndex(r => r[0] >= h),
      1,
    ),
    RINGS.length - 1,
  );
  const [a, b] = [RINGS[k - 1], RINGS[k]];
  const t = Math.min(Math.max((h - a[0]) / (b[0] - a[0]), 0), 1);
  return [2, 3, 4, 5].map(j => a[j] + (b[j] - a[j]) * t);
};

/**
 * Point `p` of a rib, in the frame of a joint `base` up the man's rest trunk (y up, its front -z),
 * moved across onto the skin's ring at its height, round the same way from the ring's middle,
 * then `lift` out of it along the ring's normal.
 */
export const hug = (p: Vec3, base: number, lift: number): Vec3 => {
  const h = base + p[1];
  const [co, rx0, ro0] = trunkAt(h);
  const [dx, dz] = [p[0], p[2] + co];
  const k = TRUNK_X.bulge?.(h, Math.atan2(Math.abs(dx), -dz)) ?? 1;
  const [rx, ro] = [rx0 * k, ro0 * k];
  const s = 1 / (Math.hypot(dx / rx, dz / ro) || 1);
  const [ex, ez] = [dx * s, dz * s];
  const [nx, nz] = [ex / rx ** 2, ez / ro ** 2];
  const l = Math.hypot(nx, nz) || 1;
  return [ex + (lift * nx) / l, p[1], ez - co + (lift * nz) / l];
};
