import { describe, expect, it } from 'vitest';
import { BAD, WINDOW_MS } from './data';
import { createLate } from './late';

/** `secs` of play with frames of `gaps`, in turn; what the watch said, and when (s). */
const play = (late: ReturnType<typeof createLate>, gaps: number[], secs: number, on = true) => {
  let t = 0;
  for (let i = 0; t < secs * 1000; i++) {
    const gap = gaps[i % gaps.length];
    t += gap;
    const seen = late(gap, on);
    if (seen !== undefined) {
      return [seen, t / 1000];
    }
  }
  return undefined;
};

describe('a match that lags', () => {
  it('is told once, with the mean of its frames, after a few bad windows', () => {
    const late = createLate();
    const [seen, at] = play(late, [16.7, 33.3], 120)!;
    expect(seen).toBeCloseTo(25, 1);
    expect(at).toBeCloseTo((BAD * WINDOW_MS) / 1000, 0);
    expect(play(late, [16.7, 33.3], 120)).toBeUndefined();
  });

  it('is not one with a late frame now and then, a hitch, or a menu open', () => {
    expect(play(createLate(), [...Array<number>(19).fill(16.7), 33.3], 200)).toBeUndefined();
    expect(play(createLate(), [16.7, 900], 200)).toBeUndefined();
    expect(play(createLate(), [40], 200, false)).toBeUndefined();
  });

  it('is not one on a display held at 30 fps by a battery saver', () => {
    expect(play(createLate(33.3), [33.3], 200)).toBeUndefined();
    expect(play(createLate(Infinity), [33.3], 200)).toBeDefined();
  });
});
