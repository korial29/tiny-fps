import { describe, expect, it } from 'vitest';
import { sample } from './sample';

describe('the dev samples', () => {
  it('give each screen the conquest it needs', () => {
    expect(sample('level').c).toBeUndefined();
    expect(sample('defence').c?.phase).toBe('fight');
    expect(sample('over').c?.phase).toBe('over');
    expect(sample('done').c?.phase).toBe('done');
    expect(sample('map').c?.phase).toBe('pick');
    expect(sample('briefing').target).toBeDefined();
  });
});
