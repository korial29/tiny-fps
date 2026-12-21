import { describe, expect, it } from 'vitest';
import { FACTIONS } from '../../../src/client/conquest/data';
import { WORLDS } from './data';

describe('the home worlds', () => {
  it('gives every faction a named world with words and a rising ramp', () => {
    for (const role of FACTIONS) {
      const w = WORLDS[role];
      expect(w.name.length).toBeGreaterThan(0);
      expect(w.lines.length).toBeGreaterThan(0);
      const heights = w.look.ramp.map(r => r[0]);
      expect(heights.length).toBeGreaterThan(1);
      expect(heights).toEqual([...heights].sort((a, b) => a - b));
    }
  });
});
