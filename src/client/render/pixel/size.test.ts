import { afterEach, describe, expect, it, vi } from 'vitest';
import { NATIVE, setPixelSize } from '../../options/pixel';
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
