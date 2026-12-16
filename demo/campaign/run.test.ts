import { describe, expect, it, vi } from 'vitest';
import { LIVES } from '../../src/client/campaign/data';
import { begin } from '../../src/client/campaign/state';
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
  it('goes to the progress after a win or a defeat, the game over at no life and the end at the last stage', () => {
    let c = begin(ROLE.MARINE, 2);
    expect(after(c, true)).toMatchObject({ view: 'progress', c: { stage: 1, lives: LIVES } });
    expect(after(c, false)).toMatchObject({ view: 'progress', c: { stage: 0, lives: LIVES - 1 } });
    c = { ...c, lives: 1 };
    expect(after(c, false).view).toBe('over');
    expect(after({ ...c, stage: 3 }, true).view).toBe('won');
  });
});

describe('roomOf', () => {
  it('gives each attempt its own room', () => {
    const c = begin(ROLE.MARINE, 2);
    expect(roomOf(c, 'b')).not.toBe(roomOf(after(c, false).c, 'b'));
  });
});
