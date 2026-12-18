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
import {
  AUTO_BUDGET,
  AUTO_CALM,
  AUTO_CALM_SHARE,
  AUTO_DOWN,
  AUTO_FRAMES,
  AUTO_MISS_MS,
  AUTO_MISS_SHARE,
  AUTO_SHARE,
  AUTO_WARM,
} from './data';

/** The grains offered, as numbers. */
const SIZES = PIXEL_SIZES.map(([s]) => s);

/** The `share` quantile of `ms` (not empty), nearest rank. */
export const quantile = (ms: readonly number[], share: number) => {
  const s = [...ms].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(share * s.length) - 1))];
};

/** The grain one step coarser than `at` among `sizes`, or `at` when it is the coarsest. */
export const coarser = (at: number, sizes: readonly number[]) =>
  [...sizes].sort((a, b) => a - b).find(s => s > at) ?? at;

/** The grain one step finer than `at` among `sizes`, or `at` when it is the finest. */
export const finer = (at: number, sizes: readonly number[]) =>
  [...sizes].sort((a, b) => b - a).find(s => s < at) ?? at;

/**
 * What one window says, drawn at the grain `at`: `t` its GPU time (the AUTO_SHARE quantile, ms),
 * `missed` the share of its frames that missed 60 Hz (an interval over AUTO_MISS_MS).
 * - Frames missed (over AUTO_MISS_SHARE) while the GPU is loaded (`t` over AUTO_DOWN): one grain
 *   coarser. The missed frames decide, not the GPU time alone: under vsync an Apple GPU clocks
 *   down and its time reads high while every frame is on time (Landfall in Fine read 21 ms at a
 *   steady 60 Hz, 2026-12-18).
 * - No frame missed (AUTO_CALM_SHARE at most) and the finer grain's cost, `t` scaled by its pixels
 *   (at / finer squared), under AUTO_BUDGET: that grain, which the match takes only after AUTO_CALM
 *   such windows in a row (createAuto()).
 * - Else nothing: the grain holds. The gap between the two is the hysteresis that keeps a map from
 *   swinging between two grains from match to match.
 */
export const step = (t: number, missed: number, at: number, sizes: readonly number[] = SIZES) => {
  if (missed > AUTO_MISS_SHARE && t > AUTO_DOWN) {
    const down = coarser(at, sizes);
    return down !== at ? down : undefined;
  }
  const up = finer(at, sizes);
  return missed <= AUTO_CALM_SHARE && up !== at && t * (at / up) ** 2 <= AUTO_BUDGET
    ? up
    : undefined;
};

interface Ext {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

/**
 * The measure for one renderer (one match on one map): begin() at a match frame's start, end()
 * before its scale-up. While the choice is Auto it times from AUTO_WARM frames in, in windows of
 * AUTO_FRAMES frames, and judges each (step()): a window that misses the refresh sets the map's
 * grain one step coarser at once; AUTO_CALM windows in a row with room for a finer grain set it
 * one step finer. Either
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
  /** The last frame's start (ms), and the window's frames and those that missed 60 Hz. */
  let last = 0;
  let seen = 0;
  let late = 0;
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
    const next = step(quantile(ms, AUTO_SHARE), late / Math.max(1, seen), at);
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
      // The frame's interval; a pause (a hidden tab, the menu) over a quarter second is no frame.
      const now = performance.now();
      const gap = now - last;
      last = now;
      if (gap < 250) {
        seen++;
        late += gap > AUTO_MISS_MS ? 1 : 0;
      }
      const drawn = pixelSize();
      if (drawn !== at || drawn !== autoSize()) {
        // A grain changed under way (the menu, a look): start a window afresh.
        at = drawn;
        ms.length = seen = late = calm = 0;
      } else if (ms.length >= AUTO_FRAMES) {
        ms.length = AUTO_FRAMES;
        judge();
        ms.length = seen = late = 0;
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
