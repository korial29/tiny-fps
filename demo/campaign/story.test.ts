import { describe, expect, it } from 'vitest';
import { CLASSES, STAGES } from '../../src/client/campaign/data';
import { INTRO, STAGE_TEXT } from './story';
import { goalOf } from './play';

describe('the story', () => {
  it('has an opening for every class and a text for every stage, each short', () => {
    for (const r of CLASSES) {
      expect(INTRO[r].length).toBeGreaterThanOrEqual(2);
      expect(INTRO[r].length).toBeLessThanOrEqual(4);
    }
    expect(STAGE_TEXT).toHaveLength(STAGES.length);
  });

  it('tells the goal of every stage by its mode', () => {
    expect(STAGES.map(goalOf).map(g => g.split(' ')[0])).toEqual([
      'Finish',
      'Hold',
      'Score',
      'Score',
    ]);
  });
});
