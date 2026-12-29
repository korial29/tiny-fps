// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Saved } from './types';

const load = async () => {
  vi.resetModules();
  const [state, pixel, shadows, detail, data] = await Promise.all([
    import('./state'),
    import('../options/pixel'),
    import('../options/shadows'),
    import('../options/detail'),
    import('./data'),
  ]);
  const drawn = () => [pixel.pixelSize(), shadows.shadows(), detail.detail()];
  const saved = (over: Partial<Saved> = {}): Saved => ({
    version: data.MEASURE_VERSION,
    screen: state.screenKey(),
    gpu: 'M2',
    picks: { quality: 2, shadows: 'standard', details: 'low' },
    why: 'measured',
    ...over,
  });
  return { ...state, ...pixel, ...shadows, ...detail, drawn, saved };
};

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('what Auto keeps', () => {
  it('draws its picks for a new player, and again on the next visit without a measure', async () => {
    let m = await load();
    m.setAuto(true);
    expect(m.drawn()).toEqual([1, 'fine', 'high']);
    expect(m.due('M2')).toBe(true);
    m.keep(m.saved());
    expect(m.drawn()).toEqual([2, 'standard', 'low']);
    m = await load();
    m.setAuto(true);
    expect(m.drawn()).toEqual([2, 'standard', 'low']);
    expect(m.due('M2')).toBe(false);
  });

  it('never stands over a choice made by hand, setting by setting, nor over one kept from before', async () => {
    localStorage.setItem('tiny-fps:shadows', 'fine');
    const m = await load();
    m.setAuto(true);
    m.keep(m.saved());
    expect(m.drawn()).toEqual([2, 'fine', 'low']);
    m.setPixelSize(1.5);
    m.keep(m.saved({ picks: { quality: 1, shadows: 'standard', details: 'medium' } }));
    expect(m.drawn()).toEqual([1.5, 'fine', 'medium']);
    m.setDetail('high');
    // Nothing left to pick: no measure.
    expect([m.autoFree(), m.due('another')]).toEqual([false, false]);
    m.release();
    expect(m.drawn()).toEqual([1, 'standard', 'medium']);
    expect(localStorage.getItem('tiny-fps:shadows')).toBeNull();
  });

  it('is off where the page does not ask, whatever is kept: the harnesses draw fixed settings', async () => {
    let m = await load();
    m.setAuto(true);
    m.keep(m.saved());
    m = await load();
    expect([m.autoOn(), m.due('M2'), m.testable()]).toEqual([false, false, false]);
    expect(m.drawn()).toEqual([1, 'fine', 'high']);
    m.setAuto(false);
    expect(m.drawn()).toEqual([1, 'fine', 'high']);
  });

  it('measures again on another GPU, screen or version of the measure, not otherwise', async () => {
    const m = await load();
    m.setAuto(true);
    m.keep(m.saved());
    expect(m.due('RTX')).toBe(true);
    // Picks in doubt: once more.
    m.keep(
      m.saved({
        pending: {
          by: 'measured',
          costs: { ms: { high: 18 }, px: { low: 1, medium: 2, high: 4 } },
        },
      }),
    );
    expect(m.due('M2')).toBe(true);
    m.keep(m.saved());
    vi.stubGlobal('devicePixelRatio', 1.5);
    expect(m.due('M2')).toBe(true);
    vi.unstubAllGlobals();
    expect(m.due('M2')).toBe(false);
    m.setLook('classic');
    expect(m.due('RTX')).toBe(false);
    m.setLook('pixel');
    localStorage.setItem('tiny-fps:auto', JSON.stringify(m.saved({ version: -1 })));
    m.setAuto(true);
    expect(m.due('M2')).toBe(true);
    localStorage.setItem('tiny-fps:auto', '{broken');
    m.setAuto(true);
    expect(m.due('M2')).toBe(true);
  });

  it('keeps for the next match alone what a match that lagged asks for', async () => {
    const m = await load();
    m.setAuto(true);
    m.keep(m.saved({ picks: { quality: 1, shadows: 'fine', details: 'high' } }));
    m.keepNext(m.saved());
    expect(m.drawn()).toEqual([1, 'fine', 'high']);
    m.setAuto(true);
    expect(m.drawn()).toEqual([2, 'standard', 'low']);
  });

  it('keeps the test asked for during a match across a reload, over choices made by hand', async () => {
    let m = await load();
    m.setAuto(true);
    m.keep(m.saved());
    ['fine', 'high'].forEach(() => m.setPixelSize(2));
    expect(m.due('M2')).toBe(false);
    m.setWish(true);
    m = await load();
    m.setAuto(true);
    expect([m.wished(), m.due('M2')]).toEqual([true, true]);
    m.setWish(false);
    m = await load();
    m.setAuto(true);
    expect([m.wished(), m.due('M2')]).toEqual([false, false]);
    // Never in a harness, whatever is kept.
    m.setWish(true);
    m = await load();
    expect([m.wished(), m.due('M2')]).toEqual([false, false]);
  });

  it('draws at a held quality for a measure, telling no one', async () => {
    const { QUALITY } = await load();
    const seen: number[] = [];
    QUALITY.watch(q => seen.push(q));
    QUALITY.hold(2);
    expect(QUALITY.value()).toBe(2);
    QUALITY.hold(undefined);
    expect([QUALITY.value(), seen]).toEqual([1, []]);
  });
});
