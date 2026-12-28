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

describe('the render (Classic, Pixel)', () => {
  it('is Pixel by default since V3, keeps its choice and tells its watchers', async () => {
    let m = await load();
    expect([m.look(), m.pixelOn()]).toEqual(['pixel', true]);
    const seen: string[] = [];
    const stop = m.onLook(l => seen.push(l));
    m.setLook('classic');
    expect(seen).toEqual(['classic']);
    expect(localStorage.getItem('tiny-fps:look')).toBe('classic');
    expect(m.pixelOn()).toBe(false);
    m.setLook('pixel');
    expect(m.pixelOn()).toBe(true);
    stop();
    m.setLook('classic');
    expect(seen).toEqual(['classic', 'pixel']);
    m = await load();
    expect(m.look()).toBe('classic');
  });

  it('ignores a name it does not offer', async () => {
    const m = await load();
    m.setLook('sepia' as never);
    expect(m.look()).toBe('pixel');
  });

  it('switches Classic and Pixel on P (nextLook)', async () => {
    const m = await load();
    const seen: string[] = [];
    m.onLook(l => seen.push(l));
    m.setLook('classic');
    for (let i = 0; i < 3; i++) {
      m.nextLook();
    }
    expect(seen).toEqual(['classic', 'pixel', 'classic', 'pixel']);
  });

  it('reads the pixel switch kept before the list, and drops it once a render is chosen', async () => {
    localStorage.setItem('tiny-fps:pixel', '0');
    let m = await load();
    expect(m.look()).toBe('classic');
    localStorage.setItem('tiny-fps:pixel', '1');
    m = await load();
    expect(m.look()).toBe('pixel');
    m.setLook('classic');
    expect(localStorage.getItem('tiny-fps:pixel')).toBeNull();
    // The new key wins over an old one left behind.
    localStorage.setItem('tiny-fps:pixel', '1');
    expect((await load()).look()).toBe('classic');
  });

  it('is Pixel when the storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const m = await load();
    expect(m.look()).toBe('pixel');
    vi.restoreAllMocks();
  });

  it('is forced by ?look= or by ?pixel=1 and ?pixel=0 without keeping it, over the kept choice', async () => {
    localStorage.setItem('tiny-fps:look', 'classic');
    vi.stubGlobal('location', { search: '?pixel=1' });
    expect((await load()).look()).toBe('pixel');
    vi.stubGlobal('location', { search: '?look=classic&pixel=1' });
    expect((await load()).look()).toBe('classic');
    vi.stubGlobal('location', { search: '?pixel=0' });
    expect((await load()).look()).toBe('classic');
    vi.stubGlobal('location', { search: '?look=sepia' });
    expect((await load()).look()).toBe('classic');
    expect(localStorage.getItem('tiny-fps:look')).toBe('classic');
  });

  it('reads the Comic look, deleted 2026-12-18, as Pixel, from the address or the store', async () => {
    vi.stubGlobal('location', { search: '?look=comic' });
    expect((await load()).look()).toBe('pixel');
    vi.stubGlobal('location', { search: '' });
    localStorage.setItem('tiny-fps:look', 'comic');
    const m = await load();
    expect([m.look(), m.pixelOn()]).toEqual(['pixel', true]);
  });
});

describe("the pixel-art mode's quality", () => {
  it('is High by default, keeps its choice, ignores a size not offered and tells its watchers', async () => {
    let m = await load();
    expect(m.pixelSize()).toBe(1);
    const seen: number[] = [];
    m.onPixelSize(s => seen.push(s));
    m.setPixelSize(0.75);
    expect(m.pixelSize()).toBe(1);
    m.setPixelSize(1.5);
    expect(seen).toEqual([1.5]);
    expect(localStorage.getItem('tiny-fps:pixel-size')).toBe('1.5');
    m = await load();
    expect(m.pixelSize()).toBe(1.5);
  });

  it('is named Low, Medium, High and Ultra', async () => {
    const m = await load();
    expect(m.PIXEL_SIZES).toEqual([
      [2, 'Low'],
      [1.5, 'Medium'],
      [1, 'High'],
      [0, 'Ultra'],
    ]);
  });

  it('has an Ultra sharper than High on a 2x screen or past 1080p only, and keeps the choice', async () => {
    let m = await load();
    m.setPixelSize(m.NATIVE);
    m = await load();
    expect(m.pixelSize()).toBe(m.NATIVE);
    expect(m.sharper(1440, 800, 2)).toBe(true);
    expect(m.sharper(1440, 800, 1.25)).toBe(true);
    expect(m.sharper(2560, 1440, 1)).toBe(true);
    expect(m.sharper(1920, 1080, 1)).toBe(false);
  });

  it('is forced for the visit by ?art=, over the kept choice', async () => {
    localStorage.setItem('tiny-fps:pixel-size', '1.5');
    vi.stubGlobal('location', { search: '?art=1' });
    const m = await load();
    expect(m.pixelSize()).toBe(1);
  });

  it("reads a kept 'auto' or an unknown value as High", async () => {
    localStorage.setItem('tiny-fps:pixel-size', 'auto');
    expect((await load()).pixelSize()).toBe(1);
    localStorage.setItem('tiny-fps:pixel-size', '0.75');
    expect((await load()).pixelSize()).toBe(1);
  });

  it("drops the Auto grain's old keys once on load", async () => {
    localStorage.setItem('tiny-fps:pixel-auto-maps', '{"landfall":2}');
    localStorage.setItem('tiny-fps:pixel-auto', '1.5');
    await load();
    expect(localStorage.getItem('tiny-fps:pixel-auto-maps')).toBeNull();
    expect(localStorage.getItem('tiny-fps:pixel-auto')).toBeNull();
  });

  it('offers whole device pixels on a 2x screen only', async () => {
    const m = await load();
    expect(m.PIXEL_SIZES.every(([s]) => Number.isInteger(s * 2))).toBe(true);
  });
});
