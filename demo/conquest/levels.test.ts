import { describe, expect, it } from 'vitest';
import { SKILLS } from '../../src/client/conquest/data';
import { DEFAULT_LEVEL, DIFFICULTIES, levelName, levelStep } from './levels';

describe('the conquest’s difficulty', () => {
  it('offers four levels, from the easiest bots to the hardest, all of them real ones', () => {
    const skills = DIFFICULTIES.map(d => d.skill);
    expect(skills).toHaveLength(4);
    expect(skills).toEqual([...new Set(skills)].sort((a, b) => a - b));
    expect([skills[0], skills[3]]).toEqual([0, SKILLS - 1]);
  });

  it('names every level, those of the conquests saved with eight too', () => {
    expect(levelName(2)).toBe('Run and gun');
    expect(levelName(3)).toBe('Skilled bots');
  });

  it('moves with the arrows, round the ends', () => {
    expect(levelStep(DEFAULT_LEVEL, 'ArrowUp')).toBe(0);
    expect(levelStep(0, 'ArrowUp')).toBe(3);
    expect(levelStep(3, 'ArrowDown')).toBe(0);
    expect(levelStep(1, 'Enter')).toBeUndefined();
  });
});
