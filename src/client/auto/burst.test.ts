import { describe, expect, it } from 'vitest';
import { timeIt } from './burst';
import type { Bench } from './burst';
import { FEW, MAX_MS, TEST_MAX_MS, VIEWS } from './data';

const PX = { low: 324_000, medium: 576_000, high: 1_296_000, ultra: 5_184_000 };

/** A machine whose frame costs `ms(q, k)`, k the frames drawn so far: the GPU's work ends in finish(). */
const machine = (ms: (q: string, k: number) => number, over: Partial<Bench> = {}) => {
  let [clock, owed, k, q] = [0, 0, 0, ''];
  const views: number[] = [];
  const bench: Bench = {
    draw: i => {
      views.push(i);
      owed += ms(q, k++);
      return true;
    },
    finish: () => {
      clock += owed;
      owed = 0;
      return true;
    },
    quality: next => void (q = next),
    now: () => clock,
    heavier: 1,
    px: PX,
    ...over,
  };
  return { ...timeIt(bench), views };
};

describe('the machine timed', () => {
  it('times each burst to its end on the GPU, over the whole turn', () => {
    const { costs, runs, views } = machine(() => 12);
    expect(costs).toEqual({ ms: { high: 12 }, px: PX });
    expect(runs.length).toBe(2);
    expect(runs.every(([q, n, ms]) => q === 'high' && n === VIEWS && ms === 12)).toBe(true);
    expect(new Set(views).size).toBe(VIEWS);
  });

  it('waits for a GPU whose clock rises: the first bursts do not decide', () => {
    const { costs } = machine((_, k) => (k < 30 ? 9 : 3));
    expect(costs!.ms.high).toBe(3);
  });

  it('goes on past a burst another program disturbed', () => {
    const { costs } = machine((_, k) => (k >= 14 && k < 26 ? 22 : 10));
    expect(costs!.ms.high).toBe(10);
  });

  it('gives High more time while it reads over the limit: another program held the GPU', () => {
    const { costs, took } = machine((q, k) => (q === 'high' && k < 28 ? 15.6 : 13));
    expect(costs!.ms).toEqual({ high: 13 });
    expect(took).toBeLessThan(MAX_MS);
  });

  it('times Low too where High is over the limit, and Ultra where High leaves room', () => {
    expect(machine(q => (q === 'high' ? 20 : 11)).costs!.ms).toEqual({ high: 20, low: 11 });
    expect(machine(q => (q === 'high' ? 4 : 7)).costs!.ms).toEqual({ high: 4, ultra: 7 });
    const px = { low: PX.low, medium: PX.medium, high: PX.high };
    expect(machine(() => 4, { px }).costs!.ms).toEqual({ high: 4 });
  });

  it("gives the player's own test long enough for a load to pass", () => {
    // Busy for its first 1.8 s, then itself.
    let clock = 0;
    const busy = (_: string) => {
      const ms = clock < 1800 ? 19 : 13;
      clock += ms;
      return ms;
    };
    expect(machine(busy, { test: true }).costs!.ms.high).toBe(13);
    clock = 0;
    expect(machine(busy).costs!.ms.high).toBe(19);
    for (const ms of [5, 20, 60, 120, 400]) {
      expect(machine(() => ms, { test: true }).took).toBeLessThanOrEqual(TEST_MAX_MS);
    }
  });

  it('tells a slow machine from one stall', () => {
    expect(machine(() => 700).slow).toBe(true);
    expect(machine((_, k) => (k ? 12 : 1490)).slow).toBe(false);
  });

  it('counts a frame as on the heaviest map', () => {
    expect(machine(() => 8, { heavier: 1.5 }).costs!.ms.high).toBe(12);
  });

  it('keeps under its limit whatever the machine, and says nothing of one too slow', () => {
    for (const ms of [1, 5, 12, 20, 30, 60, 120, 250, 400]) {
      const { took } = machine(q => (q === 'low' ? ms * 0.6 : ms));
      expect(took).toBeLessThanOrEqual(MAX_MS);
    }
    const { runs, costs } = machine(() => 60);
    expect(runs[0][1]).toBe(FEW);
    expect(costs!.ms.high).toBe(60);
    expect(machine(() => 700).costs).toBeUndefined();
  });

  it('says nothing on a context lost on the way, or that draws nothing', () => {
    let n = 0;
    const gone = machine(() => 10, { finish: () => ++n < 4 });
    expect([gone.lost, gone.costs]).toEqual([true, undefined]);
    expect(machine(() => 10, { draw: () => false }).costs).toBeUndefined();
  });
});
