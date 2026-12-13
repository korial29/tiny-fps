import { describe, expect, it } from 'vitest';
import { decode } from './art';
import { ART_H, ART_W, CTF, DEATHMATCH, MODE_KEYS, SURVIVAL } from './mode-art';

describe("the game modes' pictures", () => {
  it.each([
    ['ctf', CTF],
    ['survival', SURVIVAL],
    ['deathmatch', DEATHMATCH],
  ])('%s fills its size, every pixel in its palette', (_, picture) => {
    const [palette, pixels] = picture;
    expect(palette).toMatch(/^([0-9a-f]{6})+$/);
    expect(pixels).toHaveLength(ART_W * ART_H);
    for (const ch of new Set(pixels)) {
      expect(MODE_KEYS.indexOf(ch)).toBeGreaterThanOrEqual(0);
      expect(MODE_KEYS.indexOf(ch)).toBeLessThan(palette.length / 6);
    }
    const first = MODE_KEYS.indexOf(pixels[0]) * 6;
    const hex = [...decode(picture).slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join('');
    expect(hex).toBe(palette.slice(first, first + 6));
  });
});
