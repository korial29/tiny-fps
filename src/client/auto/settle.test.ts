import { describe, expect, it } from 'vitest';
import { BEST, LOWEST, Q } from './choose';
import { SLOW_MS } from './data';
import { lag, settle } from './settle';
import type { Costs, Saved } from './types';

const M = { version: 1, screen: 'a', gpu: 'g' };
const px = { low: 324_000, medium: 576_000, high: 1_296_000, ultra: 5_184_000 };
const costs = (high: number, ultra?: number): Costs => ({
  ms: { high, ...(ultra === undefined ? {} : { ultra }) },
  px,
});
/** Loadings in a row from a new player, each reading `reads`, ms. */
const load = (...reads: number[]) =>
  reads.reduce<Saved | undefined>((was, high) => settle(was, M, costs(high)), undefined)!;

describe('what a measure changes', () => {
  it('lowers nothing on one bad reading, whoever read it', () => {
    for (const high of [15.3, 17.6, 18.5, 28, SLOW_MS]) {
      const first = load(high);
      expect(first.picks).toEqual(BEST);
      expect(first.pending).toMatchObject({ by: 'measured' });
      expect(load(high, 13)).toEqual(load(13));
      // Not two in a row: the good one between starts again.
      expect(load(high, 13, high).picks).toEqual(BEST);
    }
  });

  it('lowers on the second in a row, by the lesser of the two', () => {
    expect(load(28, 18)).toEqual({ ...load(13), costs: costs(18), picks: load(18, 18).picks });
    expect(load(18, 18).picks!.quality).toBe(Q.medium);
  });

  it('lowers at once a machine clearly too slow, and any for the test asked for', () => {
    expect(load(SLOW_MS + 1).picks!.quality).toBe(Q.low);
    const test = settle(load(13), M, costs(18), true);
    expect([test.picks!.quality, test.pending]).toEqual([Q.medium, undefined]);
  });

  it('raises at once, to Ultra only by its own margin', () => {
    const slow = load(18, 18);
    expect(settle(slow, { ...M, screen: 'b' }, costs(13)).picks).toEqual(BEST);
    expect(settle(undefined, M, costs(4, 10)).picks!.quality).toBe(Q.ultra);
    expect(settle(undefined, M, costs(4, 11.5)).picks).toEqual(BEST);
  });

  it('forgets a reading of another screen', () => {
    const first = load(18);
    const next = settle(first, { ...M, screen: 'b' }, costs(18));
    expect([next.picks, next.pending?.by]).toEqual([BEST, 'measured']);
  });
});

describe('what a match that lagged changes', () => {
  it('confirms a bad reading, or another lag, and nothing alone', () => {
    expect(lag(load(18), 19)).toMatchObject({ why: 'late', picks: { quality: Q.medium } });
    const once = lag(load(13), 19)!;
    expect(once).toMatchObject({ picks: BEST, pending: { by: 'late' } });
    expect(settle(once, M, costs(18)).picks!.quality).toBe(Q.medium);
    const checked = settle(once, M, costs(13));
    expect(checked).toMatchObject({ picks: BEST, pending: { checked: true } });
    const twice = lag(checked, 19)!;
    expect([twice.why, twice.pending, twice.picks!.quality]).toEqual(['late', undefined, Q.medium]);
  });

  it('is dropped by a match that did not lag, without raising what earlier ones lowered', () => {
    const once = lag(load(13), 19)!;
    const twice = settle(settle(once, M, costs(13)), M, costs(13));
    expect(twice).toEqual(load(13));
    const low = lag(settle(once, M, costs(13)), 19)!;
    const again = settle(settle(lag(low, 19), M, costs(13)), M, costs(13));
    expect(again).toEqual(low);
  });

  it('changes nothing at the lowest, nor where nothing was measured', () => {
    expect(lag({ ...M, costs: costs(40), picks: LOWEST }, 60)).toBeUndefined();
    expect(lag({ ...M, picks: BEST }, 60)).toBeUndefined();
    expect(lag(undefined, 60)).toBeUndefined();
  });
});
