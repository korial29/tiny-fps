import { afterEach, describe, expect, it, vi } from 'vitest';
import { NATIVE, setPixelSize } from '../../options/pixel';
import { backing } from '../shots';
import { ART, NATIVE_PIXELS } from './data';
import { artSize, drawnSize, fineness, native } from './size';

describe('artSize', () => {
  it('draws one pixel to ART CSS pixels', () => {
    expect(ART).toBe(2);
    expect(artSize(800, 450)).toEqual([400, 225]);
    expect(artSize(1920, 1080)).toEqual([960, 540]);
  });

  it('rounds an odd side up, and keeps an empty canvas empty', () => {
    expect(artSize(801, 451)).toEqual([401, 226]);
    expect(artSize(1, 1)).toEqual([1, 1]);
    expect(artSize(0, 0)).toEqual([0, 0]);
  });

  it('takes another scale', () => {
    expect(artSize(800, 450, 3)).toEqual([267, 150]);
  });
});

describe("Ultra's size", () => {
  afterEach(() => {
    setPixelSize(1);
    vi.unstubAllGlobals();
  });

  it("is the screen's own, past the other qualities' 1080p", () => {
    vi.stubGlobal('devicePixelRatio', 2);
    expect(native(1440, 800)).toBeUndefined();
    setPixelSize(NATIVE);
    expect(native(1440, 800)).toEqual([2880, 1600]);
    expect(drawnSize(1440, 800)).toEqual([2882, 1602]);
    const [w, h] = native(2560, 1440)!;
    expect(w * h).toBeLessThanOrEqual(NATIVE_PIXELS * 1.001);
    expect(w / h).toBeCloseTo(16 / 9, 2);
  });

  it('draws as High on a 1x screen up to 1080p', () => {
    vi.stubGlobal('devicePixelRatio', 1);
    setPixelSize(NATIVE);
    expect(native(1440, 800)).toBeUndefined();
    expect(drawnSize(1440, 800)).toEqual([1442, 802]);
  });

  it("counts its pixels to one of High's, never under one", () => {
    expect(fineness(2880, 1440)).toBe(2);
    expect(fineness(1800, 1440)).toBe(1);
    expect(fineness(720, 1440)).toBe(1);
    expect(fineness(0, 0)).toBe(1);
  });
});

describe("the other qualities' size", () => {
  afterEach(() => {
    setPixelSize(1);
    vi.unstubAllGlobals();
  });
  /** The scene's target at the quality `size` on a w x h window at `dpr`, less its margins. */
  const at = (size: number, w: number, h: number, dpr: number) => {
    vi.stubGlobal('devicePixelRatio', dpr);
    setPixelSize(size);
    return drawnSize(w, h).map(c => c - 2);
  };

  it('never shades more than the canvas shows: a UHD screen at 100, 150 and 200 %', () => {
    for (const [w, h, dpr] of [
      [3840, 2160, 1],
      [2560, 1440, 1.5],
      [1920, 1080, 2],
    ]) {
      // High draws the 1080p canvas, a pixel to a pixel; Ultra the screen's own, four times as many.
      expect(at(1, w, h, dpr)).toEqual([1920, 1080]);
      expect(backing(w, h, dpr)).toEqual([1920, 1080]);
      expect(at(NATIVE, w, h, dpr)).toEqual([3840, 2160]);
      // Medium and Low as far under High as on any other screen.
      expect(at(1.5, w, h, dpr)).toEqual([1280, 720]);
      expect(at(2, w, h, dpr)).toEqual([960, 540]);
    }
  });

  it('is as it was wherever the canvas has as many pixels', () => {
    for (const [w, h, dpr] of [
      [1280, 800, 2],
      [1440, 800, 2],
      [1920, 1080, 1],
      [1707, 960, 1.5],
      [801, 451, 1],
    ]) {
      for (const size of [1, 1.5, 2]) {
        expect(at(size, w, h, dpr)).toEqual(artSize(w, h, size));
      }
    }
  });
});
