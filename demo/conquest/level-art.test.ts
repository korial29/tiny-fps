import { describe, expect, it } from 'vitest';
import { MODE_KEYS } from '../mode-art';
import { LEVEL_ART, LEVEL_H, LEVEL_W, SKULL_ART, SKULL_PX } from './level-art';

describe("the difficulty screen's pictures", () => {
  it('are four wordmarks of 320 x 40 and a skull of 24 x 24 in two frames', () => {
    expect([LEVEL_W, LEVEL_H, SKULL_PX]).toEqual([320, 40, 24]);
    expect(LEVEL_ART).toHaveLength(4);
    expect(SKULL_ART).toHaveLength(2);
    for (const [, pixels] of LEVEL_ART) {
      expect(pixels).toHaveLength(LEVEL_W * LEVEL_H);
    }
    for (const [, pixels] of SKULL_ART) {
      expect(pixels).toHaveLength(SKULL_PX * SKULL_PX);
    }
  });

  it('keep the space for a transparent pixel, every other key in their palette', () => {
    expect(MODE_KEYS).not.toContain(' ');
    for (const [palette, pixels] of [...LEVEL_ART, ...SKULL_ART]) {
      expect(palette).toMatch(/^([0-9a-f]{6})+$/);
      const keys = new Set(pixels);
      expect(keys.delete(' ')).toBe(true);
      for (const ch of keys) {
        expect(MODE_KEYS.indexOf(ch)).toBeGreaterThanOrEqual(0);
        expect(MODE_KEYS.indexOf(ch)).toBeLessThan(palette.length / 6);
      }
    }
  });
});
