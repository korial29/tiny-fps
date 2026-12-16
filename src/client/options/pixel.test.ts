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
