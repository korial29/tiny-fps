import { describe, expect, it } from 'vitest';
import { decode } from '../art';
import * as advisors from './story-advisors';
import * as briefings from './story-briefings';
import { PAINTED_OURS, PAINTED_THEIRS } from './recolour';
import * as ends from './story-ends';
import * as intros from './story-art';
import { HYOKO, KRIGARE, STORY_H, STORY_KEYS, STORY_W, TERRAN } from './story-art';

describe("the conquest's story pictures", () => {
  it('share one set of keys, STORY_W x STORY_H the old 480 x 180 (the user, 2026-12-16)', () => {
    expect([STORY_W, STORY_H]).toEqual([480, 180]);
    for (const f of [advisors, briefings, ends]) {
      expect([f.STORY_W, f.STORY_H, f.STORY_KEYS]).toEqual([480, 180, STORY_KEYS]);
    }
  });

  it('give each picture its size: 8:3, the intros redrawn at 960 x 360 (the user, 2026-12-19)', () => {
    expect(intros.SIZES).toEqual({ TERRAN: [960, 360], HYOKO: [960, 360], KRIGARE: [960, 360] });
    for (const f of [intros, advisors, briefings, ends]) {
      for (const [w, h] of Object.values(f.SIZES) as [number, number][]) {
        expect(w * 3).toBe(h * 8);
      }
    }
  });

  it.each([
    ['terran', TERRAN, intros.SIZES.TERRAN],
    ['hyoko', HYOKO, intros.SIZES.HYOKO],
    ['krigare', KRIGARE, intros.SIZES.KRIGARE],
    ['advisor terran', advisors.TERRAN, advisors.SIZES.TERRAN],
    ['advisor hyoko', advisors.HYOKO, advisors.SIZES.HYOKO],
    ['advisor krigare', advisors.KRIGARE, advisors.SIZES.KRIGARE],
    ['briefing assault', briefings.ASSAULT, briefings.SIZES.ASSAULT],
    ['briefing frontier', briefings.FRONTIER, briefings.SIZES.FRONTIER],
    ['briefing defence', briefings.DEFENCE, briefings.SIZES.DEFENCE],
    ['briefing uprising', briefings.UPRISING, briefings.SIZES.UPRISING],
    ['briefing raid', briefings.RAID, briefings.SIZES.RAID],
    ['conquest lost', ends.CONQUEST_LOST, ends.SIZES.CONQUEST_LOST],
    ['the palace', ends.THE_PALACE, ends.SIZES.THE_PALACE],
  ] as [string, typeof TERRAN, readonly [number, number]][])(
    '%s fills its size, every pixel in its palette',
    (_, picture, size) => {
      const [w, h] = size;
      const [palette, pixels] = picture;
      expect(palette).toMatch(/^([0-9a-f]{6})+$/);
      expect(pixels).toHaveLength(w * h);
      for (const ch of new Set(pixels)) {
        expect(STORY_KEYS.indexOf(ch)).toBeGreaterThanOrEqual(0);
        expect(STORY_KEYS.indexOf(ch)).toBeLessThan(palette.length / 6);
      }
      const data = decode(picture, STORY_KEYS);
      expect(data).toHaveLength(w * h * 4);
      const last = STORY_KEYS.indexOf(pixels[pixels.length - 1]) * 6;
      const hex = [...data.slice(-4, -1)].map(n => n.toString(16).padStart(2, '0')).join('');
      expect(hex).toBe(palette.slice(last, last + 6));
    },
  );

  it('give each faction its own advisor', () => {
    const all = [advisors.TERRAN, advisors.HYOKO, advisors.KRIGARE].map(p => p[1]);
    expect(new Set(all).size).toBe(3);
  });

  it.each([
    ['assault', briefings.ASSAULT, true],
    ['frontier', briefings.FRONTIER, false],
    ['defence', briefings.DEFENCE, true],
    ['uprising', briefings.UPRISING, false],
    ['raid', briefings.RAID, false],
  ] as const)(
    'paint the %s scene’s banners in the colours the game swaps',
    (_, [palette], rival) => {
      const colours = palette.match(/.{6}/g)!;
      expect(colours).toContain(PAINTED_OURS[2]);
      expect(colours.some(c => PAINTED_THEIRS.includes(c))).toBe(rival);
    },
  );
});
