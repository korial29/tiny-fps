import { afterEach, describe, expect, it, vi } from 'vitest';
import { armPixelSize, autoSize, pixelSize, setPixelSize } from '../../options/pixel';
import { coarser, createAuto, finer, quantile, step } from './auto';
import {
  AUTO_BUDGET,
  AUTO_CALM,
  AUTO_CALM_SHARE,
  AUTO_DOWN,
  AUTO_FRAMES,
  AUTO_MISS_MS,
  AUTO_MISS_SHARE,
  AUTO_WARM,
} from './data';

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

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Plays `frames` match frames on `map` at `ms` of GPU each, one in `every` of them late (an
 * interval past AUTO_MISS_MS; none when 0), the others at 60 Hz; returns the map's grain after.
 */
const match = (map: string, ms: number, frames: number, every = 0) => {
  armPixelSize(map);
  const auto = createAuto(fakeGl(() => ms));
  let now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  for (let i = 0; i < frames; i++) {
    now += every && i % every === 0 ? AUTO_MISS_MS + 5 : 1000 / 60;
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

  it('steps one grain coarser or finer, never past the ends', () => {
    expect(coarser(1, SIZES)).toBe(1.5);
    expect(coarser(1.5, SIZES)).toBe(2);
    expect(coarser(2, SIZES)).toBe(2);
    expect(finer(2, SIZES)).toBe(1.5);
    expect(finer(1.5, SIZES)).toBe(1);
    expect(finer(1, SIZES)).toBe(1);
  });

  it('steps down on missed frames under a loaded GPU, up only when calm with room: the hysteresis', () => {
    const missed = AUTO_MISS_SHARE + 0.01;
    expect(step(20, missed, 1)).toBe(1.5);
    expect(step(20, missed, 1.5)).toBe(2);
    expect(step(20, missed, 2)).toBeUndefined();
    // A GPU time that reads high at 60 Hz (an Apple GPU clocked down under vsync) is no reason.
    expect(step(21, 0, 1)).toBeUndefined();
    // Missed frames with an idle GPU are the CPU's: no grain helps.
    expect(step(AUTO_DOWN, missed, 1)).toBeUndefined();
    // Up: the finer grain's cost scaled by its pixels (Fine 2.25 times Medium's) under the budget.
    expect(step(AUTO_BUDGET / 2.25, 0, 1.5)).toBe(1);
    expect(step(AUTO_BUDGET / 2.25 + 0.1, 0, 1.5)).toBeUndefined();
    expect(step(AUTO_BUDGET / 2.25, AUTO_CALM_SHARE + 0.01, 1.5)).toBeUndefined();
    expect(step(AUTO_BUDGET / (16 / 9), AUTO_CALM_SHARE, 2)).toBe(1.5);
  });
});

describe("Auto's measure in a match, map by map", () => {
  it('keeps Fine where it holds and steps a map coarser after a window that misses the refresh', () => {
    setPixelSize('auto');
    // Fine at 60 Hz, a GPU time that reads high, a hitch in a hundred frames: it holds.
    expect(match('highline', 21, windows(8), 100)).toBe(1);
    // One window that misses is enough to step down; from the map's next match.
    expect(match('landfall', 20, windows(1), 10)).toBe(1.5);
    expect(pixelSize()).toBe(1);
    armPixelSize('landfall');
    expect(pixelSize()).toBe(1.5);
    expect(match('landfall', 20, windows(1), 10)).toBe(2);
    armPixelSize('landfall');
    expect(pixelSize()).toBe(2);
    armPixelSize('highline');
    expect(pixelSize()).toBe(1);
  });

  it('steps back finer only after AUTO_CALM calm windows in a row', () => {
    setPixelSize('auto');
    expect(match('seraphfall', 20, windows(1), 10)).toBe(1.5);
    // At Medium, 6 ms: Fine would cost 13.5, over the budget: it stays.
    expect(match('seraphfall', 6, windows(AUTO_CALM * 3))).toBe(1.5);
    // 5 ms: Fine would cost 11.3; not for a short match, nor with frames missed.
    expect(match('seraphfall', 5, windows(AUTO_CALM - 1))).toBe(1.5);
    expect(match('seraphfall', 5, windows(AUTO_CALM * 3), 20)).toBe(1.5);
    expect(match('seraphfall', 5, windows(AUTO_CALM))).toBe(1);
  });

  it('measures nothing under a grain the player picked', () => {
    setPixelSize(1);
    expect(match('tranquility', 30, windows(4), 2)).toBe(1);
    setPixelSize('auto');
    armPixelSize('tranquility');
    expect(pixelSize()).toBe(1);
  });
});
