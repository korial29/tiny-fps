// The anti-aliasing modes (the user, 2026-12-19): the Options tab's Display part offers FXAA, MSAA
// 2x, MSAA 4x and SMAA, FXAA by default as the cheapest that still smooths, in the classic render
// and in the pixel mode alike (the pixel mode's edges come out softer: the user accepts it). MSAA
// samples the scene's target; FXAA and SMAA are passes over the finished picture at the scene's
// size (render/aa/, a lazy chunk): the canvas's in the classic render, the art pixels' in the pixel
// mode, before its lines and its scaling up. Before the option the classic render had MSAA 4x and
// the pixel mode none: the renderer keeps that while no mode is set (Offscreen.aa undefined), which
// the shot harness and `?aa=base` (the perf harness) rely on so their pictures and numbers hold.
import { SAMPLES } from '../constants';

export const AA_MODES = ['fxaa', 'msaa2', 'msaa4', 'smaa'] as const;
export type Aa = (typeof AA_MODES)[number];
/** The names the Options tab gives them, in AA_MODES' order. */
export const AA_NAMES: Record<Aa, string> = {
  fxaa: 'FXAA',
  msaa2: 'MSAA 2×',
  msaa4: 'MSAA 4×',
  smaa: 'SMAA',
};
/** The mode a new player gets: FXAA, the cheapest that smooths (the user, 2026-12-19). */
export const AA_DEFAULT: Aa = 'fxaa';
/** The scene target's samples in each mode: a pass mode draws one. */
export const AA_SAMPLES: Record<Aa, number> = { fxaa: 0, msaa2: 2, msaa4: 4, smaa: 0 };

/** Whether the mode is a pass over the picture (the render/aa/ chunk), not samples. */
export const passOf = (aa: Aa | undefined) => aa === 'fxaa' || aa === 'smaa';

/**
 * The scene target's samples for a mode, in a set drawn below the canvas's size (`low`, the pixel
 * mode) or not. No mode: as before the option, 4 in the classic render, none in the pixel mode.
 */
export const samplesOf = (aa: Aa | undefined, low: boolean) =>
  aa ? AA_SAMPLES[aa] : low ? 0 : SAMPLES;

// FXAA (after Lottes' FXAA 3.11, its quality preset 12): the luma range under which a pixel is left
// alone, absolute and relative to its brightest neighbour, how much of a lone pixel's contrast is
// blurred away, and the steps along an edge in search of its ends (a constant bound: 12).
export const FXAA_MIN = 0.0312;
export const FXAA_REL = 0.125;
export const FXAA_SUBPIX = 0.75;
export const FXAA_STEPS = [1, 1, 1, 1, 1, 1.5, 2, 2, 2, 2, 4, 8];

// SMAA (after Jimenez et al., SMAA 1x at its Medium preset: no diagonal or corner detection): the
// luma step that makes an edge, the local contrast adaptation (an edge under 1 / SMAA_ADAPT of the
// strongest step round it is dropped), and the pixels searched each way along an edge for its ends,
// one at a time (a constant bound), which also sizes the area texture made at load (area.ts).
export const SMAA_THRESHOLD = 0.1;
export const SMAA_ADAPT = 2;
export const SMAA_SEARCH = 16;
