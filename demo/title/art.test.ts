import { describe, expect, it } from 'vitest';
import { decode } from '../art';
import { MODE_KEYS } from '../mode-art';
import { TITLE, TITLE_H, TITLE_W } from './art';

describe("the opening screen's picture", () => {
  const [palette, pixels] = TITLE;

  it('is 960 x 540 (the user, 2026-12-21)', () => {
    expect([TITLE_W, TITLE_H]).toEqual([960, 540]);
    expect(pixels).toHaveLength(TITLE_W * TITLE_H);
  });

  it('has at most 90 colours, every pixel in its palette', () => {
    expect(palette).toMatch(/^([0-9a-f]{6})+$/);
    expect(palette.length / 6).toBeLessThanOrEqual(90);
    for (const ch of new Set(pixels)) {
      expect(MODE_KEYS.indexOf(ch)).toBeGreaterThanOrEqual(0);
      expect(MODE_KEYS.indexOf(ch)).toBeLessThan(palette.length / 6);
    }
    expect(decode(TITLE, MODE_KEYS)).toHaveLength(TITLE_W * TITLE_H * 4);
  });
});
