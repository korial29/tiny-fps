import { describe, expect, it } from 'vitest';
import { armPixelSize, autoSize, pixelSize, setPixelSize } from '../../options/pixel';
import { coarser, createAuto, finer, finest, quantile, step } from './auto';
import { AUTO_BUDGET, AUTO_CALM, AUTO_DOWN, AUTO_FRAMES, AUTO_WARM } from './data';

const SIZES = [2, 1.5, 1];

/** A GL whose every frame's query reads `gpu()` ms, at once. */
const fakeGl = (gpu: () => number) => {
  const ext = { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 };
  return {
    QUERY_RESULT_AVAILABLE: 3,
    QUERY_RESULT: 4,
    getExtension: () => ext,
    createQuery: () => ({}),
    beginQuery: () => {},
    endQuery: () => {},
    getParameter: () => false,
    getQueryParameter: (_q: unknown, p: number) => (p === 3 ? true : gpu() * 1e6),
  } as unknown as WebGL2RenderingContext;
};

/** Plays `frames` match frames on `map` at `ms` of GPU each; returns the map's grain after. */
const match = (map: string, ms: number, frames: number) => {
  armPixelSize(map);
  const auto = createAuto(fakeGl(() => ms));
  for (let i = 0; i < frames; i++) {
    auto.begin();
    auto.end();
  }
  return autoSize(map);
};
/** A match long enough for `n` windows, past the warm-up. */
const windows = (n: number) => AUTO_WARM + 2 + (AUTO_FRAMES + 1) * n;

describe('the Auto grain', () => {
  it('takes the nearest-rank quantile', () => {
    expect(quantile([4, 1, 3, 2], 0.75)).toBe(3);
    expect(quantile([5], 0.75)).toBe(5);
  });

  it('keeps the finest grain whose cost, scaled by its pixels, fits the budget', () => {
    // Measured at Coarse: Medium costs 16/9 of it, Fine 4 times.
    expect(finest(1.9, 2, SIZES, 8)).toBe(1);
    expect(finest(4, 2, SIZES, 8)).toBe(1.5);
    expect(finest(4.6, 2, SIZES, 8)).toBe(2);
    expect(finest(20, 2, SIZES, 8)).toBe(2);
  });

  it('steps one grain coarser or finer, never past the ends', () => {
    expect(coarser(1, SIZES)).toBe(1.5);
    expect(coarser(1.5, SIZES)).toBe(2);
    expect(coarser(2, SIZES)).toBe(2);
    expect(finer(2, SIZES)).toBe(1.5);
    expect(finer(1.5, SIZES)).toBe(1);
    expect(finer(1, SIZES)).toBe(1);
  });

  it('steps down only past AUTO_DOWN, up only with room under AUTO_BUDGET: the hysteresis', () => {
    // Landfall's high views in Fine (20 ms): Medium would cost 8.9, Coarse 5.
    expect(step(20, 1)).toBe(2);
    expect(step(AUTO_DOWN + 0.5, 1)).toBe(1.5);
    expect(step(AUTO_DOWN, 1)).toBeUndefined();
    expect(step(AUTO_DOWN + 1, 2)).toBeUndefined();
    // Between the lines nothing moves, either way.
    expect(step(AUTO_BUDGET / 2.25 + 0.1, 1.5)).toBeUndefined();
    expect(step(AUTO_BUDGET / 2.25, 1.5)).toBe(1);
    expect(step(AUTO_BUDGET / (16 / 9), 2)).toBe(1.5);
  });
});

describe("Auto's measure in a match, map by map", () => {
  it('keeps Fine where it holds and steps a map coarser after a window that misses the refresh', () => {
    setPixelSize('auto');
    expect(match('highline', AUTO_DOWN - 1, windows(8))).toBe(1);
    // One window is enough to step down; the grain changes from the map's next match.
    expect(match('landfall', 20, windows(1))).toBe(2);
    expect(pixelSize()).toBe(1);
    armPixelSize('landfall');
    expect(pixelSize()).toBe(2);
    armPixelSize('highline');
    expect(pixelSize()).toBe(1);
  });

  it('steps back finer only after AUTO_CALM calm windows in a row', () => {
    setPixelSize('auto');
    expect(match('seraphfall', 20, windows(1))).toBe(2);
    // At Coarse, 4 ms: Medium would cost 7.1, under the budget; not for a short match.
    expect(match('seraphfall', 4, windows(AUTO_CALM - 1))).toBe(2);
    expect(match('seraphfall', 4, windows(AUTO_CALM))).toBe(1.5);
    // At Medium, 5 ms: Fine would cost 11.3, between the lines: it stays.
    expect(match('seraphfall', 5, windows(AUTO_CALM * 3))).toBe(1.5);
  });

  it('measures nothing under a grain the player picked', () => {
    setPixelSize(1);
    expect(match('tranquility', 30, windows(4))).toBe(1);
    setPixelSize('auto');
    armPixelSize('tranquility');
    expect(pixelSize()).toBe(1);
  });
});
