// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOFTOPS } from '../../shared/map';
import { build } from '../../shared/world';
import type { Renderer } from '../render/types';
import type { Scene } from './scene';

/** A renderer whose frame costs `ms()` on the GPU, paid when a pixel is read back. */
const load = async (ms: (quality: number) => number) => {
  vi.resetModules();
  const [auto, state, { QUALITY }] = await Promise.all([
    import('./index'),
    import('./state'),
    import('../options/pixel'),
  ]);
  state.setAuto(true);
  let [clock, owed, trials] = [0, 0, 0];
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  const rd = {
    trial: (draw: () => void) => {
      trials++;
      draw();
    },
    frame: () => {
      owed += ms(QUALITY.value());
      return true;
    },
  } as unknown as Renderer;
  const gl = {
    ...{ RGBA: 1, UNSIGNED_BYTE: 2, isContextLost: () => false },
    readPixels: () => {
      clock += owed;
      owed = 0;
    },
  } as unknown as WebGL2RenderingContext;
  const scene = {
    ...{ rd, gl, world: build(ROOFTOPS), ctf: undefined, colors: ['#f00', '#00f'], now: 0 },
  } as Scene;
  const measure = (gpu = 'M2', test = false) => auto.measure(scene, gpu, test);
  return { ...state, measure, lagged: auto.lagged, QUALITY, trials: () => trials };
};

beforeEach(() => {
  vi.stubGlobal('screen', { width: 1440, height: 900 });
  vi.stubGlobal('devicePixelRatio', 2);
});
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('a machine measured on its first match', () => {
  it('gets High with all it has, once', async () => {
    const m = await load(() => 9);
    m.measure();
    expect(m.autoSaved()).toMatchObject({
      ...{ gpu: 'M2', screen: '1440x900@2', why: 'measured' },
      picks: { quality: 1, shadows: 'fine', details: 'high' },
    });
    expect(m.due('M2')).toBe(false);
    // The quality drawn is the choice's again, not the last one timed.
    expect(m.QUALITY.value()).toBe(1);
  });

  it('is not lowered by one bad reading; the next good one leaves no trace', async () => {
    let ms = 18;
    const m = await load(() => ms);
    m.measure();
    expect(m.QUALITY.value()).toBe(1);
    expect(m.autoSaved()).toMatchObject({
      picks: { shadows: 'fine', details: 'high' },
      pending: { by: 'measured' },
    });
    expect(m.due('M2')).toBe(true);
    ms = 9;
    m.measure();
    expect(m.autoSaved()!.picks).toEqual({ quality: 1, shadows: 'fine', details: 'high' });
    expect([m.autoSaved()!.pending, m.due('M2')]).toEqual([undefined, false]);
  });

  it('is lowered by two in a row', async () => {
    const m = await load(() => 18);
    m.measure();
    m.measure();
    expect([m.QUALITY.value(), m.due('M2')]).toEqual([2, false]);
  });

  it('gets the lowest settings with no measure where the processor draws', async () => {
    const m = await load(() => 1);
    m.measure('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)');
    expect(m.autoSaved()).toMatchObject({ why: 'software', picks: { quality: 2, details: 'low' } });
    expect([m.trials(), m.due(m.autoSaved()!.gpu)]).toEqual([0, false]);
  });

  it("applies the player's own test at once, after giving it time", async () => {
    const m = await load(() => 18);
    m.measure('M2', true);
    expect([m.QUALITY.value(), m.autoSaved()!.pending]).toEqual([2, undefined]);
  });

  it('gets the lowest settings when it runs out of time, and is given a second chance', async () => {
    const m = await load(() => 900);
    m.measure();
    expect(m.autoSaved()).toMatchObject({ why: 'slow', picks: { quality: 2 } });
    expect(m.due('M2')).toBe(true);
    m.measure();
    expect(m.due('M2')).toBe(false);
  });

  it('is not measured in a hidden tab: the next match does', async () => {
    const m = await load(() => 9);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    m.measure();
    expect([m.trials(), m.autoSaved(), m.due('M2')]).toEqual([0, undefined, true]);
  });

  it('gets less after two matches in a row that lagged, and nothing changes during them', async () => {
    const m = await load(() => 9);
    m.measure();
    m.lagged(22);
    m.setAuto(true);
    // One match: held against the next, which is measured and still plays in High.
    expect([m.QUALITY.value(), m.due('M2')]).toEqual([1, true]);
    m.measure();
    m.lagged(22);
    expect(m.QUALITY.value()).toBe(1);
    m.setAuto(true);
    expect(m.QUALITY.value()).toBe(1.5);
    expect(m.autoSaved()!.why).toBe('late');
  });
});
