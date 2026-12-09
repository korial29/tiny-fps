// The xenomorph's shoulder spurs as numbers (peak.ts builds them).
import type { Vec3 } from '../../mesh';

/**
 * The spur out of each shoulder's top-back (pass 20, 2026-12-08: the hood shell gone, it rises out
 * of the skin's muscle; the peak out of each hood's top-back before) (the reference's pointed fin over the shoulder), on the
 * chest joint (pass 18b, the user: on the arm it tipped toward the head on all fours; the chest's
 * back, z, lies up then; pass 18c: its root broad and sunk in the hood's top, which rises to it,
 * so it reads as the hood's own corner; pass 18d: half as high, leaning back the tubes' way, a
 * spur at the end of the hood's back ridge): its root's middle over the shoulder's ball (0.19, 0.17, 0)
 * and its tip,
 * the right one's, the root's half length (front to back) and half width across.
 */
export const PEAK_ROOT: Vec3 = [0.17, 0.19, 0.045];
export const PEAK_TIP: Vec3 = [0.18, 0.225, 0.14];
export const PEAK_LONG = 0.04;
export const PEAK_WIDE = 0.032;
