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

describe('the render (Classic, Pixel, Comic)', () => {
  it('is Pixel by default since V3, keeps its choice and tells its watchers', async () => {
    let m = await load();
    expect([m.look(), m.pixelOn(), m.comicOn()]).toEqual(['pixel', true, false]);
    const seen: string[] = [];
    const stop = m.onLook(l => seen.push(l));
    m.setLook('classic');
    expect(seen).toEqual(['classic']);
    expect(localStorage.getItem('tiny-fps:look')).toBe('classic');
    expect(m.pixelOn()).toBe(false);
    m.setLook('comic');
    expect([m.pixelOn(), m.comicOn()]).toEqual([true, true]);
    stop();
    m.setLook('pixel');
    expect(seen).toEqual(['classic', 'comic']);
    m.setLook('comic');
    m = await load();
    expect(m.look()).toBe('comic');
  });

  it('ignores a name it does not offer', async () => {
    const m = await load();
    m.setLook('sepia' as never);
    expect(m.look()).toBe('pixel');
  });

  it('cycles Classic, Pixel, Comic and round on P (nextLook)', async () => {
    const m = await load();
    const seen: string[] = [];
    m.onLook(l => seen.push(l));
    m.setLook('classic');
    for (let i = 0; i < 4; i++) {
      m.nextLook();
    }
    expect(seen).toEqual(['classic', 'pixel', 'comic', 'classic', 'pixel']);
  });

  it('reads the pixel switch kept before the list, and drops it once a render is chosen', async () => {
    localStorage.setItem('tiny-fps:pixel', '0');
    let m = await load();
    expect(m.look()).toBe('classic');
    localStorage.setItem('tiny-fps:pixel', '1');
    m = await load();
    expect(m.look()).toBe('pixel');
    m.setLook('comic');
    expect(localStorage.getItem('tiny-fps:pixel')).toBeNull();
    // The new key wins over an old one left behind.
    localStorage.setItem('tiny-fps:pixel', '0');
    expect((await load()).look()).toBe('comic');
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
    vi.stubGlobal('location', { search: '?look=comic' });
    expect((await load()).look()).toBe('comic');
    vi.stubGlobal('location', { search: '?look=comic&pixel=0' });
    expect((await load()).look()).toBe('comic');
    localStorage.setItem('tiny-fps:look', 'comic');
    vi.stubGlobal('location', { search: '?pixel=0' });
    expect((await load()).look()).toBe('classic');
    vi.stubGlobal('location', { search: '?look=sepia' });
    expect((await load()).look()).toBe('comic');
    expect(localStorage.getItem('tiny-fps:look')).toBe('comic');
  });
});

describe("the pixel-art mode's grain", () => {
  it('is Fine by default, keeps its choice, ignores a size not offered and tells its watchers', async () => {
    let m = await load();
    expect(m.pixelSize()).toBe(1);
    m.setPixelSize(1);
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

describe('the Auto grain, per map', () => {
  it('is the default choice since 2026-12-18 and draws Fine on a map not measured', async () => {
    const m = await load();
    expect(m.pixelChoice()).toBe(m.AUTO);
    expect(m.pixelSize()).toBe(1);
    m.armPixelSize('landfall');
    expect(m.pixelSize()).toBe(1);
    expect(localStorage.getItem('tiny-fps:pixel-size')).toBeNull();
  });

  it("keeps a grain for each map, drawn from that map's next match", async () => {
    let m = await load();
    m.armPixelSize('landfall');
    m.setAutoSize(1.5);
    // Never in the middle of the match.
    expect(m.pixelSize()).toBe(1);
    m.armPixelSize('highline');
    expect(m.pixelSize()).toBe(1);
    m.armPixelSize('landfall');
    expect(m.pixelSize()).toBe(1.5);
    expect(JSON.parse(localStorage.getItem('tiny-fps:pixel-auto-maps')!)).toEqual({
      landfall: 1.5,
    });
    expect(m.autoOthers()).toEqual([['landfall', 1.5]]);
    m = await load();
    m.armPixelSize('landfall');
    expect(m.pixelSize()).toBe(1.5);
    m.armPixelSize('tranquility');
    expect(m.pixelSize()).toBe(1);
  });

  it('draws a grain the player picks as it is, on every map, and comes back to its own', async () => {
    let m = await load();
    m.armPixelSize('landfall');
    m.setAutoSize(2);
    m.setPixelSize(1);
    m.armPixelSize('landfall');
    expect(m.pixelSize()).toBe(1);
    m = await load();
    m.armPixelSize('landfall');
    expect([m.pixelChoice(), m.pixelSize()]).toEqual([1, 1]);
    m.setPixelSize(m.AUTO);
    expect(m.pixelSize()).toBe(2);
    expect(localStorage.getItem('tiny-fps:pixel-size')).toBe('auto');
  });

  it('ignores a grain not offered, a finding with no map, and a broken store', async () => {
    localStorage.setItem('tiny-fps:pixel-auto-maps', '{"landfall": 0.5, "seraphfall": 2}');
    let m = await load();
    m.armPixelSize('landfall');
    expect(m.pixelSize()).toBe(1);
    m.armPixelSize('seraphfall');
    expect(m.pixelSize()).toBe(2);
    localStorage.setItem('tiny-fps:pixel-auto-maps', 'not json');
    m = await load();
    m.setAutoSize(2);
    expect(m.autoOthers()).toEqual([]);
    m.armPixelSize('seraphfall');
    expect(m.pixelSize()).toBe(1);
  });

  it('migrates the single grain kept before 2026-12-18 as the one every new map starts from', async () => {
    localStorage.setItem('tiny-fps:pixel-size', 'auto');
    localStorage.setItem('tiny-fps:pixel-auto', '1.5');
    let m = await load();
    expect(localStorage.getItem('tiny-fps:pixel-auto')).toBeNull();
    expect(m.pixelSize()).toBe(1.5);
    m.armPixelSize('highline');
    expect(m.pixelSize()).toBe(1.5);
    m.setAutoSize(1);
    m = await load();
    m.armPixelSize('highline');
    expect(m.pixelSize()).toBe(1);
    m.armPixelSize('landfall');
    expect([m.pixelSize(), m.autoStart()]).toEqual([1.5, 1.5]);
    expect(m.autoOthers()).toEqual([['highline', 1]]);
  });
});
