import { describe, expect, it } from 'vitest';
import { decode } from '../art';
import { HYOKO, KRIGARE, STORY_H, STORY_KEYS, STORY_W, TERRAN } from './story-art';

describe("the conquest's story pictures", () => {
  it('are 480 x 180, the size of every story scene (the user, 2026-12-16)', () => {
    expect([STORY_W, STORY_H]).toEqual([480, 180]);
  });

  it.each([
    ['terran', TERRAN],
    ['hyoko', HYOKO],
    ['krigare', KRIGARE],
  ])('%s fills its size, every pixel in its palette', (_, picture) => {
    const [palette, pixels] = picture;
    expect(palette).toMatch(/^([0-9a-f]{6})+$/);
    expect(pixels).toHaveLength(STORY_W * STORY_H);
    for (const ch of new Set(pixels)) {
      expect(STORY_KEYS.indexOf(ch)).toBeGreaterThanOrEqual(0);
      expect(STORY_KEYS.indexOf(ch)).toBeLessThan(palette.length / 6);
    }
    const data = decode(picture, STORY_KEYS);
    expect(data).toHaveLength(STORY_W * STORY_H * 4);
    const last = STORY_KEYS.indexOf(pixels[pixels.length - 1]) * 6;
    const hex = [...data.slice(-4, -1)].map(n => n.toString(16).padStart(2, '0')).join('');
    expect(hex).toBe(palette.slice(last, last + 6));
  });
});
