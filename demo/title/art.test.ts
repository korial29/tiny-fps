import { describe, expect, it } from 'vitest';
import { decode } from '../art';
import { MODE_KEYS } from '../mode-art';
import { TITLE, TITLE_H, TITLE_W } from './art';
import { BACKDROP } from './backdrop';

describe.each([
  ["the opening screen's picture", TITLE, 90],
  ["the menus' background, its scenery alone", BACKDROP, 32],
] as const)('%s', (_, picture, most) => {
  const [palette, pixels] = picture;

  it('is 480 x 270, pixels large enough to see (the user, 2026-12-23)', () => {
    expect([TITLE_W, TITLE_H]).toEqual([480, 270]);
    expect(pixels).toHaveLength(TITLE_W * TITLE_H);
  });

  it(`has at most ${most} colours, every pixel in its palette`, () => {
    expect(palette).toMatch(/^([0-9a-f]{6})+$/);
    expect(palette.length / 6).toBeLessThanOrEqual(most);
    for (const ch of new Set(pixels)) {
      expect(MODE_KEYS.indexOf(ch)).toBeGreaterThanOrEqual(0);
      expect(MODE_KEYS.indexOf(ch)).toBeLessThan(palette.length / 6);
    }
    expect(decode(picture, MODE_KEYS)).toHaveLength(TITLE_W * TITLE_H * 4);
  });
});
