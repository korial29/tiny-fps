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
  it('is off by default, keeps its choice and tells its watchers', async () => {
    let m = await load();
    expect(m.pixelOn()).toBe(false);
    const seen: boolean[] = [];
    const stop = m.onPixel(on => seen.push(on));
    m.setPixel(true);
    expect(seen).toEqual([true]);
    expect(localStorage.getItem('tiny-fps:pixel')).toBe('1');
    stop();
    m.setPixel(false);
    expect(seen).toEqual([true]);
    m.setPixel(true);
    m = await load();
    expect(m.pixelOn()).toBe(true);
  });

  it('is forced on by ?pixel=1 without keeping it', async () => {
    vi.stubGlobal('location', { search: '?pixel=1' });
    const m = await load();
    expect(m.pixelOn()).toBe(true);
    expect(localStorage.getItem('tiny-fps:pixel')).toBeNull();
  });
});
