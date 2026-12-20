import { describe, expect, it, vi } from 'vitest';
import { clear, load, save } from '../../src/client/conquest/store';
import { attack, begin, targets } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';
import { ROLE } from '../../src/shared/kit';
import { enterPalace } from '../../src/client/conquest/palace';
import { after, afterPalace, offensiveResult, once, roomOf, wonBy } from './run';
import { sample } from './sample';
import { viewOf } from './view';

describe('once', () => {
  it('settles with the first call only: an end then a quit records one match', () => {
    const settle = vi.fn();
    const one = once(settle);
    one(true);
    one(false);
    expect(settle).toHaveBeenCalledTimes(1);
    expect(settle).toHaveBeenCalledWith(true, 0);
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

describe('a picked attack, saved when Fight is pressed', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  it('comes back from a reload as the same fight, at its briefing', () => {
    const c = begin(ROLE.MARINE, 2, 5);
    const fight = attack(c, targets(c)[0]);
    const store = memory();
    save(fight, store);
    const back = load(store)!;
    expect(back).toEqual(fight);
    expect(viewOf('map', back)).toBe('map');
    expect(viewOf('briefing', back)).toBe('briefing');
    clear(store);
    expect(load(store)).toBeUndefined();
  });

  it('counts a quit after the reload as a defeat, once, and moves the turn on', () => {
    const c = begin(ROLE.MARINE, 2, 5);
    const fight = attack(c, targets(c)[0]);
    const store = memory();
    save(fight, store);
    const settle = vi.fn();
    const one = once(w => settle(after(load(store)!, w)));
    one(false);
    one(true);
    expect(settle).toHaveBeenCalledTimes(1);
    const next = settle.mock.calls[0][0].c;
    expect(next.taken[fight.pending!.territory]).toBeUndefined();
    expect(next.owners[fight.pending!.territory]).toBe(fight.owners[fight.pending!.territory]);
  });
});

describe('the palace fight, through the flow (the user, 2026-12-19)', () => {
  const memory = () => {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };
  const open = sample('palace').c!;

  it('opens after the 12th territory: the palace scene leads in, then its briefing', () => {
    expect(viewOf('map', open)).toBe('done');
    expect(viewOf('palace', open)).toBe('palace');
  });

  it('keeps the conquest won after a defeat, a quit or a reload, and offers the retry', () => {
    const store = memory();
    // Fight pressed: the try saved before the match.
    const fighting = enterPalace(open);
    save(fighting, store);
    const reloaded = load(store)!;
    expect(viewOf('palace', reloaded)).toBe('retry');
    const lost = afterPalace(reloaded, false);
    expect(lost.view).toBe('retry');
    expect(lost.c.phase).toBe('done');
    expect(lost.c.owners).toEqual(open.owners);
    expect(roomOf(enterPalace(lost.c), 'x')).not.toBe(roomOf(fighting, 'x'));
  });

  it('shows the victory scene after a win, then the credits, the complete flag saved', () => {
    const store = memory();
    const won = afterPalace(enterPalace(open), true, 1);
    expect(won.view).toBe('victory');
    save(won.c, store);
    const back = load(store)!;
    expect(back.palace?.won).toBe(true);
    expect(viewOf('credits', back)).toBe('credits');
    expect(viewOf('map', back)).toBe('victory');
  });
});

describe('an offensive', () => {
  const end = { won: true, reason: 'points', squadsLost: 0, heroDowns: 1 } as const;

  it('settles once with its won flag and stars, the territory taken on a win', () => {
    const c = sample('offensive').c!;
    const settle = vi.fn((w: boolean, stars: number) => after(c, w, stars));
    const one = once(settle);
    one(...offensiveResult(end));
    // The quit that follows the end changes nothing.
    one(false);
    expect(settle).toHaveBeenCalledTimes(1);
    expect(settle).toHaveBeenCalledWith(true, 0b011);
    const next = settle.mock.results[0].value.c as Conquest;
    expect(next.owners[c.pending!.territory]).toBe(c.role);
    expect(next.stars?.[c.pending!.territory]).toBe(0b011);
    expect(next.lastMode).toBe('offensive');
  });

  it('counts a defeat or a draw as a loss, with no star', () => {
    expect(offensiveResult({ ...end, won: false })).toEqual([false, 0]);
    expect(offensiveResult({ ...end, won: false, reason: 'time' })).toEqual([false, 0]);
  });

  it('is a counter-attack on Highline for the Terran sample, a rival attack for the others', () => {
    expect(sample('offensive', 'terran').c!.pending).toMatchObject({
      kind: 'counter',
      mode: 'offensive',
    });
    expect(sample('offensive', 'krigare').c!.pending).toMatchObject({
      kind: 'attack',
      mode: 'offensive',
      enemy: ROLE.MARINE,
    });
  });
});
