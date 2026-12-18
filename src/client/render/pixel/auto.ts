// The Auto grain's measure (options/pixel.ts AUTO; the user, 2026-12-16: detect the machine's power
// and set the right option): the GPU's time for each match frame, by EXT_disjoint_timer_query_webgl2,
// from the frame's start (Art.begin) to just before the scale-up onto the canvas (the pass's own
// cost follows the canvas, not the grain, and the wait for the display is no work). One query a
// frame: consecutive ones split the render pass on a tiled GPU (demo/perf-probe.ts). Without the
// extension (Safari, Firefox) nothing is measured and Auto keeps the grain it has: Fine on a new map.
import {
  AUTO,
  PIXEL_SIZES,
  autoSize,
  pixelChoice,
  pixelSize,
  setAutoSize,
} from '../../options/pixel';
import { AUTO_BUDGET, AUTO_CALM, AUTO_DOWN, AUTO_FRAMES, AUTO_SHARE, AUTO_WARM } from './data';

/** The grains offered, as numbers. */
const SIZES = PIXEL_SIZES.map(([s]) => s);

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

/** The grain one step finer than `at` among `sizes`, or `at` when it is the finest. */
export const finer = (at: number, sizes: readonly number[]) =>
  [...sizes].sort((a, b) => b - a).find(s => s < at) ?? at;

/**
 * What one window's GPU time `t` (its AUTO_SHARE quantile, at the grain `at`) says:
 * - over AUTO_DOWN, the frames miss the refresh: a coarser grain, the finest of them whose cost
 *   scaled by its pixels fits AUTO_BUDGET (the coarsest when none does);
 * - else, when the next finer grain's scaled cost fits AUTO_BUDGET: that grain, which the match
 *   takes only after AUTO_CALM such windows in a row (createAuto());
 * - else nothing: the grain holds. The gap between AUTO_BUDGET and AUTO_DOWN is the hysteresis
 *   that keeps a map from swinging between two grains from match to match.
 */
export const step = (t: number, at: number, sizes: readonly number[] = SIZES) => {
  if (t > AUTO_DOWN) {
    const down = sizes.filter(s => s > at);
    return down.length ? finest(t, at, down, AUTO_BUDGET) : undefined;
  }
  const up = finer(at, sizes);
  return up !== at && t * (at / up) ** 2 <= AUTO_BUDGET ? up : undefined;
};

interface Ext {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

/**
 * The measure for one renderer (one match on one map): begin() at a match frame's start, end()
 * before its scale-up. While the choice is Auto it times from AUTO_WARM frames in, in windows of
 * AUTO_FRAMES frames, and judges each (step()): a window that misses the refresh sets the map's
 * grain coarser at once; AUTO_CALM windows in a row with room for a finer grain set it finer. Either
 * is kept for the map (options/pixel.ts setAutoSize()) and drawn from its next match on, never in
 * this one; the measure then stops for the match.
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
  /** The grain the window's frames were drawn at; a window that saw another is dropped. */
  let at = 0;
  /** The windows in a row with room for a finer grain. */
  let calm = 0;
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
  /** Judges a full window drawn at `at`, the grain Auto draws the map in. */
  const judge = () => {
    const next = step(quantile(ms, AUTO_SHARE), at);
    if (next === undefined) {
      calm = 0;
    } else if (next > at || ++calm >= AUTO_CALM) {
      setAutoSize(next);
      done = true;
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
      const drawn = pixelSize();
      if (drawn !== at || drawn !== autoSize()) {
        // A grain changed under way (the menu, a look): start a window afresh.
        at = drawn;
        ms.length = 0;
        calm = 0;
      } else if (ms.length >= AUTO_FRAMES) {
        ms.length = AUTO_FRAMES;
        judge();
        ms.length = 0;
        if (done) {
          return;
        }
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
