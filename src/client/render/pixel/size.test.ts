import { describe, expect, it } from 'vitest';
import { ART } from './data';
import { artSize } from './size';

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
