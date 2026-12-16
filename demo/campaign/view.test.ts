import { describe, expect, it } from 'vitest';
import { LIVES } from '../../src/client/campaign/data';
import { begin, record } from '../../src/client/campaign/state';
import { ROLE } from '../../src/shared/kit';
import { TITLE, viewOf } from './view';
import type { View } from './view';

describe('viewOf', () => {
  const c = begin(ROLE.NINJA, 3);
  it('starts a campaign at its level, then its class once a level is picked', () => {
    expect(viewOf('progress', undefined)).toBe('level');
    expect(viewOf('class', undefined)).toBe('level');
    expect(viewOf('class', undefined, true)).toBe('class');
    expect(viewOf('stage', undefined, true)).toBe('level');
  });

  it('shows the progress where a saved campaign is asked the level or the class', () => {
    expect(viewOf('level', c)).toBe('progress');
    expect(viewOf('class', c)).toBe('progress');
    expect((['intro', 'stage', 'progress'] as View[]).map(v => viewOf(v, c))).toEqual([
      'intro',
      'stage',
      'progress',
    ]);
  });

  it('shows the game over with no life left and the end with every stage won', () => {
    let lost = c;
    for (let i = 0; i < LIVES; i++) {
      lost = record(lost, false);
    }
    expect(viewOf('stage', lost)).toBe('over');
    let won = c;
    for (let i = 0; i < 4; i++) {
      won = record(won, true);
    }
    expect(viewOf('stage', won)).toBe('won');
  });

  it('titles every screen', () => {
    expect(Object.keys(TITLE)).toHaveLength(7);
  });
});
