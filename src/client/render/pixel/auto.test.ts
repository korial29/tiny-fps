import { describe, expect, it } from 'vitest';
import { coarser, decide, finest, quantile } from './auto';
import { AUTO_BUDGET, AUTO_DOWN } from './data';

const SIZES = [2, 1.5, 1];
const frames = (ms: number) => Array.from({ length: 300 }, () => ms);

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

  it('steps one grain coarser, never past the coarsest', () => {
    expect(coarser(1, SIZES)).toBe(1.5);
    expect(coarser(1.5, SIZES)).toBe(2);
    expect(coarser(2, SIZES)).toBe(2);
  });

  it('decides the first grain once, then only steps down at the grain found when it runs over', () => {
    // Landfall up close at Coarse (4.6 ms, 2026-12-16): Fine would cost 19 ms, Medium 8.2.
    expect(decide(frames(4.6), 2, undefined)).toBe(2);
    expect(decide(frames(AUTO_BUDGET / 4), 2, undefined)).toBe(1);
    expect(decide(frames(AUTO_DOWN - 1), 1, 1)).toBeUndefined();
    expect(decide(frames(AUTO_DOWN + 1), 1, 1)).toBe(1.5);
    // A frame time over the line at a grain the player chose is not Auto's to change.
    expect(decide(frames(AUTO_DOWN + 1), 2, 1)).toBeUndefined();
  });
});
