import { describe, expect, it } from 'vitest';
import { END, REWIND, STEPS } from '../data';
import { buildDown, buildTick, buildUp, climbPace, restAt, whole } from './build';
import { BACK, PEAK, SOUND_RATE, TICK } from './data';

const [up, down, tick] = [buildUp, buildDown, buildTick].map(b => whole(b()));
const peak = (c: Float32Array[]) =>
  Math.max(...c.map(s => s.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
/** The level from second `a` to `b`. */
const rms = ([s]: Float32Array[], a: number, b: number) => {
  const part = s.subarray(Math.round(a * SOUND_RATE), Math.round(b * SOUND_RATE));
  return Math.sqrt(part.reduce((m, v) => m + v * v, 0) / part.length);
};
/** The mean slope against the level: higher is brighter. */
const bright = (c: Float32Array[], a: number, b: number) =>
  rms([c[0].map((v, i) => v - (c[0][i - 1] ?? 0))], a, b) / rms(c, a, b);

describe("the faction pick's sounds", () => {
  it('last as long as the animation, there and back', () => {
    expect(up[0].length / SOUND_RATE).toBeCloseTo(END, 3);
    expect(down[0].length / SOUND_RATE).toBeCloseTo(END / REWIND, 3);
  });

  it('swell with the climb and settle with the world', () => {
    const [from, to] = STEPS.climb;
    const mid = (from + to) / 2;
    expect(climbPace(mid)).toBeCloseTo(1, 2);
    const top = rms(up, mid - 0.4, mid + 0.4);
    expect(rms(up, from, from + 0.4)).toBeLessThan(top / 2);
    expect(rms(up, to - 0.2, to)).toBeLessThan(0.7 * top);
    expect(bright(up, mid, mid + 0.5)).toBeGreaterThan(1.2 * bright(up, from + 0.4, from + 0.8));
    // Back: the same, mirrored and faster.
    const back = (END - mid) / REWIND;
    expect(rms(down, back - 0.1, back + 0.1)).toBeGreaterThan(5 * rms(down, 0, 0.2));
  });

  it('are gone when the narrator speaks', () => {
    expect(restAt()).toBeLessThan(STEPS.climb[1]);
    expect(rms(up, END - 0.3, END)).toBeLessThan(rms(up, 3.2, 3.9) / 100);
  });

  it('neither clip nor click', () => {
    expect(peak(up)).toBeCloseTo(PEAK, 2);
    expect(peak(down)).toBeCloseTo(PEAK * BACK, 2);
    expect(peak(tick)).toBeCloseTo(TICK.peak, 2);
    for (const c of [...up, ...down, ...tick]) {
      expect(Math.abs(c[0])).toBeLessThan(1e-3);
      expect(Math.abs(c.at(-1)!)).toBeLessThan(1e-3);
    }
  });
});
