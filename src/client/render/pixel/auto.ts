// The Auto grain's measure (options/pixel.ts AUTO; the user, 2026-12-16: detect the machine's power
// and set the right option): the GPU's time for each match frame, by EXT_disjoint_timer_query_webgl2,
// from the frame's start (Art.begin) to just before the scale-up onto the canvas (the pass's own
// cost follows the canvas, not the grain, and the wait for the display is no work). One query a
// frame: consecutive ones split the render pass on a tiled GPU (demo/perf-probe.ts). Without the
// extension (Safari, Firefox) nothing is measured and Auto stays at the safe grain.
import {
  AUTO,
  PIXEL_SIZES,
  autoSize,
  pixelChoice,
  pixelSize,
  setAutoSize,
} from '../../options/pixel';
import { AUTO_BUDGET, AUTO_DOWN, AUTO_FRAMES, AUTO_SHARE, AUTO_WARM } from './data';

/** The `share` quantile of `ms` (not empty), nearest rank. */
export const quantile = (ms: readonly number[], share: number) => {
  const s = [...ms].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(share * s.length) - 1))];
};

/**
 * The finest of `sizes` whose cost, `ms` measured at the grain `at` scaled by its pixels against
 * those (at / size squared), stays under `budget`; the coarsest when none does.
 */
export const finest = (ms: number, at: number, sizes: readonly number[], budget: number) => {
  const fits = sizes.filter(s => ms * (at / s) ** 2 <= budget);
  return fits.length ? Math.min(...fits) : Math.max(...sizes);
};

/** The grain one step coarser than `at` among `sizes`, or `at` when it is the coarsest. */
export const coarser = (at: number, sizes: readonly number[]) =>
  [...sizes].sort((a, b) => a - b).find(s => s > at) ?? at;

/**
 * What a match's measured frames (`ms`, AUTO_FRAMES of them at the grain `at`) decide: with no
 * grain found yet, the finest that fits; else, when the frames ran over AUTO_DOWN at the grain
 * found, one coarser; else nothing.
 */
export const decide = (ms: readonly number[], at: number, found: number | undefined) => {
  const sizes = PIXEL_SIZES.map(([s]) => s);
  const t = quantile(ms, AUTO_SHARE);
  if (found === undefined) {
    return finest(t, at, sizes, AUTO_BUDGET);
  }
  return at === found && t > AUTO_DOWN ? coarser(at, sizes) : undefined;
};

interface Ext {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

/**
 * The measure for one renderer (one match): begin() at a match frame's start, end() before its
 * scale-up. It times while the choice is Auto, from AUTO_WARM frames in, until AUTO_FRAMES frames
 * are read, decides once (decide()) and stops for the match.
 */
export const createAuto = (gl: WebGL2RenderingContext) => {
  // Asked for at the first frame measured, not when the mode is set up.
  let ext: Ext | null | undefined;
  const pending: WebGLQuery[] = [];
  const spare: WebGLQuery[] = [];
  const ms: number[] = [];
  let frames = 0;
  let open: WebGLQuery | undefined;
  let done = false;
  /** Reads back the queries the GPU has finished, in order; a disturbed one is left out. */
  const collect = () => {
    while (ext && pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = pending.shift()!;
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        ms.push((gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6);
      }
      spare.push(q);
    }
  };
  return {
    begin: () => {
      // A frame that never reached its scale-up (a lost context) left its query open: drop it.
      if (open && ext) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        spare.push(open);
        open = undefined;
      }
      if (done || pixelChoice() !== AUTO || ++frames <= AUTO_WARM) {
        return;
      }
      ext ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') as Ext | null;
      if (!ext) {
        done = true;
        return;
      }
      collect();
      if (ms.length >= AUTO_FRAMES) {
        done = true;
        const next = decide(ms.slice(0, AUTO_FRAMES), pixelSize(), autoSize());
        if (next !== undefined) {
          setAutoSize(next);
        }
        return;
      }
      open = spare.pop() ?? gl.createQuery()!;
      gl.beginQuery(ext.TIME_ELAPSED_EXT, open);
    },
    end: () => {
      if (open && ext) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        pending.push(open);
        open = undefined;
      }
    },
  };
};
