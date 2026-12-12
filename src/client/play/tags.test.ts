import { describe, expect, it } from 'vitest';
import { NEUTRAL_COLOR, XENO_COLOR } from '../../shared/survival';
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerInfo } from '../../shared/types';
import { setKin } from '../survival/crawler/kin';
import { tagColor } from './tags';

describe('name tags', () => {
  // The user, 2026-12-12, round 5: a zombie wears its victim's colours, its name alone is red.
  it("writes a zombie's name in the xenomorphs' red, the others' in their own colour", () => {
    setKin([
      { id: 1, kind: KIND.ZOMBIE, of: 2 },
      { id: 3, kind: KIND.CRAWLER },
    ] as PlayerInfo[]);
    const colors = new Map([
      [1, NEUTRAL_COLOR],
      [2, NEUTRAL_COLOR],
      [3, XENO_COLOR],
    ]);
    expect(tagColor(1, colors)).toBe(XENO_COLOR);
    expect(tagColor(2, colors)).toBe(NEUTRAL_COLOR);
    expect(tagColor(3, colors)).toBe(XENO_COLOR);
    expect(tagColor(9, colors)).toBe('');
    setKin([]);
  });
});
