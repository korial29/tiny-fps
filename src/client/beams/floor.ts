// The least size of what glows (ribbons and discs, geometry.ts) in the pixel mode, where the scene
// is drawn without MSAA at a pixel to ART CSS pixels (render/pixel/): a bolt or a trail thinner than
// one of its pixels fell between their middles and was drawn as dots, or not at all. No DOM, no GL.
import type { Vec3 } from '../mesh';

/**
 * `k`: the half width a ribbon keeps at least, as a share of its distance from the eye (metres a
 * metre): half of Art.trace scene pixels there, set by Renderer.frame() each frame; 0 off the
 * pixel mode, where nothing changes.
 */
export const FLOOR = { k: 0 };

/** The half width (or radius) `w` (>= 0) of a glow at `c` seen from `eye`, at least `s` times FLOOR's there. */
export const floored = (w: number, eye: Vec3, c: Vec3, s = 1) =>
  FLOOR.k ? Math.max(w, FLOOR.k * s * Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2])) : w;

/**
 * The least width of a lightning's halo (tesla/strand.ts), in FLOOR's: three pixels, so that a
 * pixel of its colour stays on each side of the white core's one, the bolt readable on a pale floor
 * far off once the core is drawn without a dark outline (the user, 2026-12-15).
 */
export const HALO_FLOOR = 3;

/**
 * A spark's ring in the pixel mode (beams/paint.ts), in FLOOR's: three pixels across under its
 * white middle, of its own hue made pure (hued()). Without the dark outline it had, a white dot of
 * a pixel or two was lost on a pale floor (the user, 2026-12-15).
 */
export const SPARK_RING = 3;

/** The hue of a glow's colour `rgb`: nine tenths of its grey taken out, its brightest channel at 1. */
export const hued = (rgb: number[]) => {
  const g = 0.9 * Math.min(...rgb);
  const m = Math.max(...rgb) - g || 1;
  return rgb.map(c => (c - g) / m);
};
