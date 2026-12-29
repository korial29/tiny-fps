import { describe, expect, it } from 'vitest';
import { choose, costOf, lower, LOWEST, Q, rungs } from './choose';
import { LIMIT_MS, ULTRA_MS } from './data';
import type { Costs, Picks } from './types';

/** The M2's screen, 1440 x 900 at 2x. */
const M2 = { low: 324_000, medium: 576_000, high: 1_296_000, ultra: 5_184_000 };
const costs = (ms: Costs['ms'], px: Costs['px'] = M2): Costs => ({ ms, px });
const BEST = { quality: Q.high, shadows: 'fine', details: 'high' };

describe('the settings chosen from what a frame costs', () => {
  it('gives the M2 High with all it has, and not Ultra (it holds 60 fps so, 2026-12-29)', () => {
    for (const high of [12, 12.5, 13, 13.5, 14, 14.5]) {
      expect(choose(costs({ high }))).toEqual(BEST);
    }
  });

  it('gives Ultra only where it was measured itself, with a clear margin', () => {
    expect(choose(costs({ high: 3, ultra: 6 }))).toEqual({ ...BEST, quality: Q.ultra });
    expect(choose(costs({ high: 6, ultra: ULTRA_MS + 0.1 }))).toEqual(BEST);
    // Not measured, or not offered on this screen: High is enough.
    expect(choose(costs({ high: 1 }))).toEqual(BEST);
    const px = { low: M2.low, medium: M2.medium, high: M2.high };
    expect(choose(costs({ high: 1, ultra: 1 }, px))).toEqual(BEST);
  });

  it('gives up Details first, then Shadows, then Quality', () => {
    const seen: string[] = [];
    for (let high = 14; high < 60; high += 0.05) {
      const p = choose(costs({ high, low: high * 0.58 }));
      const name = `${p.quality} ${p.shadows} ${p.details}`;
      if (seen.at(-1) !== name) {
        seen.push(name);
      }
    }
    expect(seen).toEqual([
      '1 fine high',
      '1 fine medium',
      '1 fine low',
      '1 standard low',
      '1.5 standard low',
      '2 standard low',
    ]);
    expect(LOWEST).toEqual({ quality: Q.low, shadows: 'standard', details: 'low' });
  });

  it('never picks a setting dearer than the limit while a cheaper one holds it', () => {
    for (let high = 2; high < 80; high += 0.7) {
      const c = costs({ high, low: high * 0.5 });
      const p = choose(c);
      const holds = rungs(c).some(r => r.quality !== Q.ultra && costOf(c, r) <= LIMIT_MS);
      expect(costOf(c, p) <= LIMIT_MS).toBe(holds);
    }
  });

  it('leaves out a quality that shades no fewer pixels: a UHD screen at 100 % draws 1080p in all three', () => {
    const same = { low: 2_073_600, medium: 2_073_600, high: 2_073_600, ultra: 8_294_400 };
    expect(new Set(rungs(costs({ high: 40 }, same)).map(p => p.quality))).toEqual(
      new Set([Q.ultra, Q.high]),
    );
    expect(choose(costs({ high: 40 }, same))).toEqual({
      quality: Q.high,
      shadows: 'standard',
      details: 'low',
    });
  });

  it('takes a Low read dearer than High as noise', () => {
    const c = costs({ high: 20, low: 22 });
    expect(costOf(c, { ...BEST, quality: Q.low } as Picks)).toBe(20);
  });
});

describe('the settings after a match that lagged', () => {
  const c = costs({ high: 13 });
  it('are a rung lower at the least, and more when it lagged more', () => {
    expect(lower(c, BEST as Picks, 15.5)).toEqual({ ...BEST, details: 'low' });
    expect(lower(c, BEST as Picks, 14)).toEqual({ ...BEST, details: 'medium' });
    expect(lower(c, BEST as Picks, 20).quality).toBe(Q.medium);
    expect(lower(c, BEST as Picks, 60)).toEqual(LOWEST);
  });
  it('come down from Ultra to High, and stop at the lowest', () => {
    const u = costs({ high: 4, ultra: 9 });
    expect(lower(u, { ...BEST, quality: Q.ultra } as Picks, 20)).toEqual(BEST);
    expect(lower(c, LOWEST, 40)).toEqual(LOWEST);
  });
});
