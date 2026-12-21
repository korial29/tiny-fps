import { describe, expect, it } from 'vitest';
import { END, PLACE } from './data';
import { columnX, shotAt } from './timeline';

describe('the pick timeline', () => {
  it('starts with the three emblems in their columns', () => {
    for (const picked of [-1, 0, 1, 2]) {
      const s = shotAt(0, picked);
      s.emblems.forEach((e, i) => {
        expect(e.x).toBeCloseTo(columnX(i));
        expect(e.alpha).toBe(1);
      });
      expect(s.climb).toBe(0);
    }
  });

  it('ends with the picked emblem in place and the others gone', () => {
    for (const picked of [0, 1, 2]) {
      const s = shotAt(END, picked);
      s.emblems.forEach((e, i) => {
        if (i == picked) {
          expect(e.x).toBeCloseTo(PLACE.emblem.x);
          expect(e.y).toBeCloseTo(PLACE.emblem.y);
          expect(e.size).toBeCloseTo(PLACE.emblem.size);
          expect(e.alpha).toBe(1);
        } else {
          expect(e.alpha).toBe(0);
        }
      });
      expect([s.climb, s.tie, s.name]).toEqual([1, 1, 1]);
    }
  });

  it('keeps the choice at any time when nothing is picked', () => {
    expect(shotAt(END, -1)).toEqual(shotAt(0, -1));
    expect(shotAt(3, -1).climb).toBe(0);
  });
});
