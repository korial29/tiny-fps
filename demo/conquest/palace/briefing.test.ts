import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../src/shared/kit';
import { sample } from '../sample';
import { LAUGH_TEXT, PALACE_ADVICE, PALACE_STAKE } from '../story';
import { PALACE_GOAL } from './briefing';
import { palaceBriefingOf } from './briefing';

describe('the palace briefing', () => {
  it('gives each faction its advisor’s palace line, the palace map and 3 mates of its faction', () => {
    for (const [faction, role] of [
      ['terran', ROLE.MARINE],
      ['hyoko', ROLE.NINJA],
      ['krigare', ROLE.HUNTER],
    ] as const) {
      const b = palaceBriefingOf(sample('palace', faction).c!);
      expect(b.retry).toBe(false);
      expect(b.region).toBe('The Palace');
      expect(b.lines[0]).toBe(PALACE_ADVICE[role]);
      expect(b.bots).toMatch(/^You and 3 /);
      // No region bonuses for the last fight: the band fits unscrolled.
      expect(b.lines).toEqual([PALACE_ADVICE[role], PALACE_GOAL, PALACE_STAKE]);
    }
  });

  it('laughs first after a defeat, and offers the retry', () => {
    const b = palaceBriefingOf(sample('retry').c!);
    expect(b.retry).toBe(true);
    expect(b.lines).toEqual([LAUGH_TEXT, PALACE_ADVICE[ROLE.MARINE], PALACE_GOAL]);
    expect(b.headline).toBe('Try 2');
  });
});
