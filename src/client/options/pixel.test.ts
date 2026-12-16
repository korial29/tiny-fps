// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

const load = () => {
  vi.resetModules();
  return import('./pixel');
};

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('the pixel-art switch', () => {
  it('is on by default since V3, keeps its choice and tells its watchers', async () => {
    let m = await load();
    expect(m.pixelOn()).toBe(true);
    const seen: boolean[] = [];
    const stop = m.onPixel(on => seen.push(on));
    m.setPixel(false);
    expect(seen).toEqual([false]);
    expect(localStorage.getItem('tiny-fps:pixel')).toBe('0');
    stop();
    m.setPixel(true);
    expect(seen).toEqual([false]);
    m.setPixel(false);
    m = await load();
    expect(m.pixelOn()).toBe(false);
  });

  it('keeps the classic render chosen before V3', async () => {
    localStorage.setItem('tiny-fps:pixel', '0');
    const m = await load();
    expect(m.pixelOn()).toBe(false);
  });

  it('is on when the storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const m = await load();
    expect(m.pixelOn()).toBe(true);
    vi.restoreAllMocks();
  });

  it('is forced on by ?pixel=1 or off by ?pixel=0 without keeping it, over the kept choice', async () => {
    vi.stubGlobal('location', { search: '?pixel=1' });
    localStorage.setItem('tiny-fps:pixel', '0');
    expect((await load()).pixelOn()).toBe(true);
    localStorage.clear();
    vi.stubGlobal('location', { search: '?pixel=0' });
    expect((await load()).pixelOn()).toBe(false);
    expect(localStorage.getItem('tiny-fps:pixel')).toBeNull();
  });
});

describe("the pixel-art mode's grain", () => {
  it('is Coarse by default, keeps its choice, ignores a size not offered and tells its watchers', async () => {
    let m = await load();
    expect(m.pixelSize()).toBe(2);
    const seen: number[] = [];
    m.onPixelSize(s => seen.push(s));
    m.setPixelSize(0.75);
    expect(m.pixelSize()).toBe(2);
    m.setPixelSize(1.5);
    expect(seen).toEqual([1.5]);
    expect(localStorage.getItem('tiny-fps:pixel-size')).toBe('1.5');
    m = await load();
    expect(m.pixelSize()).toBe(1.5);
  });

  it('is forced for the visit by ?art=, over the kept choice', async () => {
    localStorage.setItem('tiny-fps:pixel-size', '1.5');
    vi.stubGlobal('location', { search: '?art=1' });
    const m = await load();
    expect(m.pixelSize()).toBe(1);
  });

  it('offers whole device pixels on a 2x screen only', async () => {
    const m = await load();
    expect(m.PIXEL_SIZES.every(([s]) => Number.isInteger(s * 2))).toBe(true);
  });
});

describe('the Auto grain', () => {
  it('is the default, draws Coarse until it has measured, and applies a finding from the next match', async () => {
    let m = await load();
    expect(m.pixelChoice()).toBe(m.AUTO);
    expect(m.pixelSize()).toBe(2);
    expect(m.autoSize()).toBeUndefined();
    m.setAutoSize(1);
    expect(m.pixelSize()).toBe(2);
    m.armPixelSize();
    expect(m.pixelSize()).toBe(1);
    expect(localStorage.getItem('tiny-fps:pixel-auto')).toBe('1');
    m = await load();
    expect(m.pixelSize()).toBe(1);
  });

  it('gives way to a size the player picks, and comes back to its finding', async () => {
    const m = await load();
    m.setAutoSize(1.5);
    m.setPixelSize(2);
    m.armPixelSize();
    expect(m.pixelSize()).toBe(2);
    m.setPixelSize(m.AUTO);
    expect(m.pixelSize()).toBe(1.5);
    expect(localStorage.getItem('tiny-fps:pixel-size')).toBe('auto');
  });
});
