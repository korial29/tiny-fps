import { describe, expect, it, vi } from 'vitest';
import { attack, begin, targets } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';
import { ROLE } from '../../src/shared/kit';
import { after, once, roomOf, wonBy } from './run';

describe('once', () => {
  it('settles with the first call only: an end then a quit records one match', () => {
    const settle = vi.fn();
    const one = once(settle);
    one(true);
    one(false);
    expect(settle).toHaveBeenCalledTimes(1);
    expect(settle).toHaveBeenCalledWith(true);
  });
});

describe('wonBy', () => {
  const game = (over: Partial<Parameters<typeof wonBy>[0]> = {}) => ({
    result: () => ({ score: [3, 1] as [number, number], players: [] }),
    you: () => 4,
    players: () =>
      [{ id: 4, team: 0, name: 'me' }] as ReturnType<Parameters<typeof wonBy>[0]['players']>,
    ...over,
  });
  it('tells a win from the player’s own team', () => {
    expect(wonBy(game())).toBe(true);
    expect(wonBy(game({ players: () => [{ id: 4, team: 1, name: 'me' }] as never }))).toBe(false);
  });
  it('counts a missing result or player as a defeat', () => {
    expect(wonBy(game({ result: () => undefined }))).toBe(false);
    expect(wonBy(game({ you: () => undefined }))).toBe(false);
    expect(wonBy(game({ players: () => [] }))).toBe(false);
  });
});

describe('after', () => {
  const c = begin(ROLE.MARINE, 2, 5);
  const fight = attack(c, targets(c)[0]);

  it('goes back to the map after a win or a defeat, the territory taken only on a win', () => {
    const won = after(fight, true);
    const lost = after(fight, false);
    expect([won.view, lost.view]).toEqual(['map', 'map']);
    expect(won.c.taken[fight.pending!.territory]).toBe(0);
    expect(lost.c.taken[fight.pending!.territory]).toBeUndefined();
  });

  it('goes to the end screen when the capital falls or every territory is held', () => {
    const capital: Conquest = {
      ...fight,
      pending: { territory: 'cinder-roof', kind: 'counter', mode: 'ctf', enemy: ROLE.HUNTER },
    };
    expect(after(capital, false).view).toBe('over');
    expect(after(capital, true).view).toBe('map');
  });
});

describe('roomOf', () => {
  it('gives each fight its own room', () => {
    const c = begin(ROLE.MARINE, 2, 5);
    const a = attack(c, targets(c)[0]);
    const b = attack(c, targets(c)[1]);
    expect(roomOf(a, 'x')).not.toBe(roomOf(b, 'x'));
    expect(roomOf(a, 'x')).not.toBe(roomOf(after(a, false).c, 'x'));
  });
});
