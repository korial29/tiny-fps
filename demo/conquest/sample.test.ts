import { describe, expect, it } from 'vitest';
import { ROLE } from '../../src/shared/kit';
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

  it('give the intro and the briefing the faction asked for', () => {
    expect(sample('intro', 'krigare').c?.role).toBe(ROLE.HUNTER);
    expect(sample('briefing', 'hyoko').c?.role).toBe(ROLE.NINJA);
    expect(sample('briefing').c?.role).toBe(ROLE.MARINE);
  });
});
