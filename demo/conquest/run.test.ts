import { describe, expect, it, vi } from 'vitest';
import { clear, load, save } from '../../src/client/conquest/store';
import { attack, begin, targets } from '../../src/client/conquest/state';
import type { Conquest } from '../../src/client/conquest/types';
import { ROLE } from '../../src/shared/kit';
import { enterPalace } from '../../src/client/conquest/palace';
import {
  after,
  afterEscape,
  afterPalace,
  offensiveResult,
  offensiveXp,
  once,
  roomOf,
  wonBy,
} from './run';
import { exile } from '../../src/client/conquest/caves';
import { createProfile, loadProfile } from '../../src/client/profile/store';
import { XP } from '../../src/shared/rank/data';
import { sample } from './sample';
import { raised } from './caves/screens';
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

describe('after the Jarl', () => {
  it('names no nemesis: he would come back among the next match’s bots', () => {
    const b = begin(ROLE.MARINE, 2, 5);
    const c = attack({ ...b, offered: ['driftwood-cove'] }, 'driftwood-cove');
    const foe = { name: 'The Jarl', role: ROLE.HUNTER, rank: 1 };
    expect(after(c, false, 0, { foe, slain: false }).c.nemesis).toBeUndefined();
  });
  it('nor after the insurgent city, whose rebels have no names', () => {
    const c = sample('uprising').c!;
    const foe = { name: 'Rebel', role: ROLE.HUNTER, rank: 1 };
    expect(after(c, false, 0, { foe, slain: false }).c.nemesis).toBeUndefined();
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

describe("an offensive's XP", () => {
  const profile = () => {
    const m = new Map<string, string>();
    return createProfile({ getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) });
  };
  const end = { won: true, reason: 'points', squadsLost: 0, heroDowns: 0 } as const;

  it('gives the match, the win and a star each, the streak bonus on top', () => {
    expect(offensiveXp(end, 0, profile())).toBe(XP.MATCH + XP.WIN + 3 * XP.STAR);
    expect(offensiveXp({ ...end, heroDowns: 1 }, 0, profile())).toBe(
      XP.MATCH + XP.WIN + 2 * XP.STAR,
    );
    // The streak's share of the match's gain, the stars after it, as the game's end counts them.
    const match = XP.MATCH + XP.WIN;
    expect(offensiveXp(end, 2, profile())).toBe(match + Math.round(0.2 * match) + 3 * XP.STAR);
  });

  it('gives a draw the match alone, and takes a loss back from a profile that has XP', () => {
    expect(offensiveXp({ ...end, won: false, winner: -1 }, 0, profile())).toBe(XP.MATCH);
    const p = profile();
    p.add(1000);
    expect(offensiveXp({ ...end, won: false, winner: 1 }, 0, p)).toBe(XP.MATCH + XP.LOSS);
  });
});

describe('after the caves', () => {
  /** A profile of `xp`, and what its storage holds. */
  const profile = (xp: number) => {
    let kept: string | null = JSON.stringify({ xp });
    const storage = { getItem: () => kept, setItem: (_: string, v: string) => void (kept = v) };
    return { live: createProfile(storage), saved: () => loadProfile(storage).xp };
  };
  const c = exile(begin(ROLE.MARINE, 2, 5));

  it.each([
    [0, 150, true],
    [100, 150, true],
    [150, 150 + XP.MATCH + XP.WIN, false],
    [2000, 2000 + XP.MATCH + XP.WIN, false],
  ])('takes a profile of %i XP to %i', (xp, to, up) => {
    const p = profile(xp);
    const next = afterEscape(c, true, p.live);
    expect(p.saved()).toBe(to);
    expect(next.rise).toEqual({ xp: to, gained: to - xp });
    expect(raised(next.rise)).toBe(up);
    expect(next.view).toBe('promotion');
  });

  it('pays once: a second win of the same conquest gives nothing more', () => {
    const p = profile(0);
    const first = afterEscape(c, true, p.live);
    const again = afterEscape(first.c, true, p.live);
    expect(again.rise.gained).toBe(0);
    expect(p.saved()).toBe(150);
  });

  it('is no turn: the conquest is as it began, its first pick to make', () => {
    expect(afterEscape(c, true, profile(0).live).c).toEqual(begin(ROLE.MARINE, 2, 5));
  });

  it('stays to do, and pays nothing, after a quit', () => {
    const p = profile(100);
    const next = afterEscape(c, false, p.live);
    expect([next.c, next.view]).toEqual([c, 'escape']);
    expect(p.saved()).toBe(100);
  });

  it('has a room of its own', () => {
    expect(roomOf(c, 'b')).toBe('conquest-5-escape-b');
  });
});
