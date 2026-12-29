import { describe, expect, it } from 'vitest';
import { build, ray } from '../world';
import { CAVES } from './level';
import { LAND } from './data';
import { comes, settle } from './land';
import { bayOf } from './ship';

describe('the place the ship lands on', () => {
  it('lets a shot through until the ship has touched down, and again in a new match', () => {
    const w = build(CAVES);
    const grid = new Map([...w.grid].map(([k, l]) => [k, [...l]]));
    const s = w.caves!;
    const y = s.def.ship.at[1];
    // Down through its roof, over the bay.
    const [a, , b] = bayOf(s.def.ship);
    const shot = () => ray(w, [a, y + 6, b], [0, -1, 0], 5);
    comes(w);
    expect(shot()).toBe(5);
    s.called = true;
    for (let k = 1; k < LAND.TOUCH; k++) {
      comes(w);
    }
    expect(shot()).toBe(5);
    comes(w);
    expect(shot()).toBeLessThan(3);
    // As it was built, in its order: his page and the host push him out alike.
    expect(w.grid).toEqual(grid);
    [s.called, s.came] = [false, 0];
    settle(w);
    expect(shot()).toBe(5);
  });
});
