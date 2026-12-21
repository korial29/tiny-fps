import { describe, expect, it } from 'vitest';
import { FACTIONS } from '../../../src/client/conquest/data';
import { factionKey } from '../start';
import { WORLDS } from './data';
import { shownAt } from './reading';
import { CUES } from './voice/cues';

describe('the text in step with the reading', () => {
  it('ends each phrase of the written text with the voice, for every faction', () => {
    for (const role of FACTIONS) {
      const text = WORLDS[role].lines.join('\n');
      const cues = CUES[factionKey(role)];
      for (const [to, start, end] of cues) {
        expect(end).toBeGreaterThan(start);
        expect(text.slice(0, to)).toMatch(/[.,]$/);
        expect(shownAt(cues, end)).toBe(to);
      }
      expect(cues.map(c => c[0])).toContain(WORLDS[role].lines[0].length);
      expect(shownAt(cues, Infinity)).toBe(text.length);
    }
  });

  it('goes evenly through a phrase and waits in a silence', () => {
    const cues = [
      [10, 0, 1],
      [30, 2, 4],
    ] as const;
    expect([0, 0.5, 1, 1.9, 3, 9].map(t => shownAt(cues, t))).toEqual([0, 5, 10, 10, 20, 30]);
  });
});
