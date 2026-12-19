// The drawn strokes' numbers (stroke.ts): the pens a map's procedural textures draw their seams,
// rivets, cracks and chips with. Widths, wobbles and waves are in texels of the texture drawn on.
//
// The user, 2026-12-19 (lot 3 toward a painted-comic FPS reference, after the brown ink #921 and
// the ambient occlusion #933): hand-drawn detail inside the textures: thin dark-brown strokes for
// panel seams, rivet dots along them, a few hairline cracks and chips on concrete, a painted
// two-tone band; slightly irregular (a wobble, a varying weight), sparse, never a dense noise.
import type { Pen } from './stroke';

/** The ink's colour in the albedo, 0-255: a dark warm brown, the pixel mode's ink's family (render/pixel/data.ts OUTLINE_TINT). */
export const INK_RGB = [68, 48, 36];

/**
 * A panel seam: three texels wide (about 2 cm on Highline's 128 texels a metre, two or three
 * screen pixels a few metres off: two texels drew nothing once mipmapped), swaying by a texel
 * and a bit over a wave of some 60, its weight dropping by up to half along it, and lifting off
 * now and then (a gap where the wave's noise falls under 0.12).
 */
export const SEAM: Pen = { width: 3, weight: 0.5, wobble: 1.2, wave: 60, gap: 0.12 };

/** A hairline crack: a texel or so, tapering to its tip; its kinks (crack()) are its wobble. */
export const CRACK: Pen = { width: 1.8, weight: 0.3, wobble: 0, wave: 12, gap: 0 };
/** How far a crack's heading turns at each kink (radians either way), and how many texels between kinks. */
export const CRACK_TURN = 0.9;
export const CRACK_KINK = 5;

/** A rivet's dot: its radius jitters by this share, its centre by this many texels. */
export const RIVET_JITTER = 0.25;
export const RIVET_SHIFT = 0.4;
