// The Dictator's hunt (boss/hunt.ts): how long, how he loses his mark, who comes next, who pulls him.
import { describe, expect, it } from 'vitest';
import { FAR, HUNT, LOST, PULL, PULL_IN } from './acts';
import { candidates, follow, hunt, mark, puller, struck } from './hunt';

describe('the Dictator’s hunt', () => {
  it('lasts HUNT ticks at most', () => {
    const h = hunt();
    for (let k = 1; k < HUNT; k++) {
      expect(follow(h, 5, true)).toBe('on');
    }
    expect(follow(h, 5, true)).toBe('over');
  });

  it('is lost LOST ticks in a row out of his sight, not less', () => {
    const h = hunt();
    for (let k = 1; k < LOST; k++) {
      expect(follow(h, 5, false)).toBe('on');
    }
    expect(follow(h, 5, true)).toBe('on');
    for (let k = 1; k < LOST; k++) {
      expect(follow(h, 5, false)).toBe('on');
    }
    expect(follow(h, 5, false)).toBe('lost');
  });

  it('is lost past FAR, but only once he has had him nearer', () => {
    const h = hunt();
    expect(follow(h, FAR + 4, true)).toBe('on');
    expect(follow(h, FAR - 1, true)).toBe('on');
    expect(follow(h, FAR + 1, true)).toBe('lost');
    mark(h, 2);
    expect(h).toMatchObject({ on: 0, near: false, last: 2 });
  });

  it('takes another red than the last, unless he is alone', () => {
    const up = [{ id: 2 }, { id: 3 }];
    expect(candidates(up, 2)).toEqual([{ id: 3 }]);
    expect(candidates([{ id: 2 }], 2)).toEqual([{ id: 2 }]);
  });

  it('turns to another red who did him PULL damage within PULL_IN', () => {
    const h = hunt();
    struck(h, 2, 99, 0);
    struck(h, 3, PULL - 1, 0);
    expect(puller(h, 2, 1)).toBeUndefined();
    struck(h, 3, 1, 10);
    expect(puller(h, 2, 11)).toBe(3);
    expect(puller(h, 2, PULL_IN)).toBeUndefined();
  });
});
