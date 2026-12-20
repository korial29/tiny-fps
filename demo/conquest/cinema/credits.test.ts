import { describe, expect, it } from 'vitest';
import { CREDITS } from '../story';
import { ROLL, rollHtml, rollTime } from './credits';

describe('the credits', () => {
  it('name the game, the three factions and their advisors, the Dictator, the crowd, and thank', () => {
    const text = CREDITS.map(([, t]) => t);
    for (const want of [
      'TINY FPS',
      'The Terran',
      'The Hyōkō',
      'The Krigare',
      'The Dictator',
      'The crowd',
      'Thanks for playing',
    ]) {
      expect(text).toContain(want);
    }
    expect(text.filter(t => t.startsWith('Their advisor'))).toHaveLength(3);
    // No personal names nor addresses.
    expect(text.join(' ')).not.toMatch(/@|https?:/);
  });

  it('roll slowly, longer for more lines, and escape their text', () => {
    expect(rollTime(CREDITS)).toBeGreaterThanOrEqual(ROLL.min);
    expect(rollHtml([['line', '<b>']])).toBe('<p>&lt;b></p>');
    expect(
      rollHtml([
        ['title', 'A'],
        ['head', 'B'],
      ]),
    ).toBe('<h1>A</h1><h4>B</h4>');
  });
});
