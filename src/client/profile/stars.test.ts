import { STAR_NAMES } from './stars';
import { beaten } from '../../shared/boss/names';
import { describe, expect, it } from 'vitest';
import { ALERT } from '../../shared/infiltration/types';
import { XP } from '../../shared/rank/data';
import type { PlayerState, Snapshot } from '../../shared/types';
import { createXpEvents } from './events';
import { createRun } from './run';
import { maskOf, starsOf } from './stars';
import type { StarInput } from './stars';
import { createProfile } from './store';
import { barText } from './summary';
import { standing } from './store';

const base = (o: Partial<StarInput>): StarInput => ({
  mode: 'ctf',
  outcome: 'win',
  elapsed: 100,
  limit: 300,
  caps: 0,
  officerDowns: 0,
  alarms: 0,
  vipDowns: 0,
  deaths: 0,
  ...o,
});

describe('starsOf', () => {
  it('gives nothing without the win', () => {
    expect(starsOf(base({ outcome: 'loss', caps: 2 }))).toEqual([false, false, false]);
    expect(starsOf(base({ outcome: 'draw' }))).toEqual([false, false, false]);
  });
  it('ctf: win, under half the clock, an own capture', () => {
    expect(starsOf(base({ caps: 1 }))).toEqual([true, true, true]);
    expect(starsOf(base({ caps: 0 }))).toEqual([true, true, false]);
    expect(starsOf(base({ elapsed: 150, caps: 1 }))).toEqual([true, false, true]);
    expect(starsOf(base({ elapsed: 149 }))[1]).toBe(true);
    expect(starsOf(base({ elapsed: undefined }))[1]).toBe(false);
  });
  it('deathmatch: the third star allows two deaths', () => {
    const d = (deaths: number) => starsOf(base({ mode: 'deathmatch', deaths }))[2];
    expect([d(0), d(2), d(3)]).toEqual([true, true, false]);
  });
  it('survival: one fall for the second star, none for the third; the clock is no measure', () => {
    const s = (deaths: number) => starsOf(base({ mode: 'survival', deaths, elapsed: 290 }));
    expect(s(0)).toEqual([true, true, true]);
    expect(s(1)).toEqual([true, true, false]);
    expect(s(2)).toEqual([true, false, false]);
  });
  it('infiltration: the win, one alarm at most, no life lost, whatever the clock', () => {
    const s = (alarms: number, deaths: number) =>
      starsOf(base({ mode: 'infiltration', alarms, deaths, elapsed: 290, officerDowns: 1 }));
    expect(s(0, 0)).toEqual([true, true, true]);
    expect(s(1, 1)).toEqual([true, true, false]);
    expect(s(2, 0)).toEqual([true, false, true]);
    expect(starsOf(base({ mode: 'infiltration', outcome: 'loss' }))).toEqual([false, false, false]);
  });
  it('assassination: the third star is the officer downed by the player himself', () => {
    const a = (officerDowns: number) => starsOf(base({ mode: 'assassination', officerDowns }));
    expect(a(0)).toEqual([true, true, false]);
    expect(a(1)).toEqual([true, true, true]);
    expect(starsOf(base({ mode: 'assassination', officerDowns: 1, elapsed: 150 }))).toEqual([
      true,
      false,
      true,
    ]);
    expect(starsOf(base({ mode: 'assassination', officerDowns: 2, outcome: 'loss' }))).toEqual([
      false,
      false,
      false,
    ]);
  });
  it('makes a mask', () => {
    expect(maskOf([true, false, true])).toBe(5);
    expect(maskOf([])).toBe(0);
  });
});

const mem = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};
const snap = (clock: number, down = 0, over = false) =>
  ({
    clock,
    over,
    flags: [],
    players: [{ id: 1, down } as PlayerState],
    score: [0, 0],
  }) as unknown as Snapshot;
const you = { id: 1, team: 0 };
const end = (caps: number) => ({
  t: 'end' as const,
  score: [2, 0] as [number, number],
  players: [{ id: 1, name: 'me', team: 0, caps, returns: 0, frags: 0 }],
});

describe('the stars in the XP events', () => {
  it('adds a deed line a star earned, named by mode, and counts the falls from the snapshots', () => {
    const p = createProfile(mem());
    const ev = createXpEvents(createRun(p), p);
    [300, 299, 200, 100].forEach(c => ev.snap(snap(c), you));
    ev.snap(snap(90, 40), you);
    ev.snap(snap(80, 30), you); // still the same fall
    ev.snap(snap(70, 0, true), you); // over: ignored
    const s = ev.end(end(1), you);
    // Won in 220 s of 300 (no quick star), one own capture, one fall (no limit in ctf for it).
    expect(s.stars.map(x => x.on)).toEqual([true, false, true]);
    expect(s.lines.filter(l => l.label).map(l => l.label)).toEqual([
      '★ Mission accomplished',
      '★ Own capture',
    ]);
    // The row of stars and the star lines come from the same mask.
    expect(s.stars.filter(x => x.on).length).toBe(
      s.lines.filter(l => l.deed.startsWith('star')).length,
    );
    expect(p.xp()).toBe(XP.CAPTURE + XP.MATCH + XP.WIN + 2 * XP.STAR);
  });
  it('assassination: the own frag on the officer earns the third star, another one does not', () => {
    const run = (who: number) => {
      const p = createProfile(mem());
      const ev = createXpEvents(createRun(p), p);
      ev.snap(snap(240), you);
      ev.snap(snap(200), you);
      ev.frag({ t: 'frag', by: 1, who, how: 0, n: 1 }, you, () => 1, undefined, 7);
      return ev.end({ ...end(0), win: 0 }, you, 'assassination');
    };
    expect(run(7).stars).toEqual([
      { on: true, name: 'Mission accomplished' },
      { on: true, name: 'Won in half the time' },
      { on: true, name: 'Officer downed by you' },
    ]);
    expect(run(8).stars.map(x => x.on)).toEqual([true, true, false]);
  });
  it('infiltration: counts each alarm raised and the lives lost from the snapshots', () => {
    const run = (alerts: number[], down = 0) => {
      const p = createProfile(mem());
      const ev = createXpEvents(createRun(p), p);
      alerts.forEach((alert, i) => {
        const s = { alert, lives: 3, seen: false, doubt: 0, by: -1, aware: 0 };
        ev.snap({ ...snap(480 - i, i == 1 ? down : 0), sneak: s }, you);
      });
      return ev.end({ ...end(0), win: 0 }, you, 'assassination').stars;
    };
    // One alarm, held over several snapshots, then a search.
    expect(run([ALERT.CALM, ALERT.ALARM, ALERT.ALARM, ALERT.SEARCHING])).toEqual([
      { on: true, name: 'Mission accomplished' },
      { on: true, name: 'One alarm at most' },
      { on: true, name: 'No life lost' },
    ]);
    expect(run([ALERT.ALARM, ALERT.CALM, ALERT.ALARM], 30).map(x => x.on)).toEqual([
      true,
      false,
      false,
    ]);
  });
  it('uprising: the win, under half the clock, no life lost, and never the night infiltration’s', () => {
    const run = (left: number, down = 0) => {
      const p = createProfile(mem());
      const ev = createXpEvents(createRun(p), p);
      const revolt = { lives: 3, weak: [] };
      ev.snap({ ...snap(600), revolt }, you);
      ev.snap({ ...snap(left, down), revolt }, you);
      return ev.end({ ...end(0), win: 0 }, you, 'assassination').stars;
    };
    expect(run(400)).toEqual([
      { on: true, name: 'Mission accomplished' },
      { on: true, name: 'Won in half the time' },
      { on: true, name: 'No life lost' },
    ]);
    expect(run(100, 30).map(x => x.on)).toEqual([true, false, false]);
    expect(starsOf(base({ mode: 'uprising', outcome: 'loss' }))).toEqual([false, false, false]);
  });
  it('escort: the win, the VIP never downed, then under half the clock', () => {
    expect(starsOf(base({ mode: 'escort' }))).toEqual([true, true, true]);
    expect(starsOf(base({ mode: 'escort', vipDowns: 2 }))).toEqual([true, false, true]);
    expect(starsOf(base({ mode: 'escort', elapsed: 200 }))).toEqual([true, true, false]);
    expect(starsOf(base({ mode: 'escort', outcome: 'loss' }))).toEqual([false, false, false]);
  });
  it('escort: the end message’s blue score is the VIP’s downs', () => {
    const run = (downs: number) => {
      const p = createProfile(mem());
      const ev = createXpEvents(createRun(p), p);
      ev.snap(snap(300), you);
      ev.snap(snap(200), you);
      return ev.end({ ...end(0), score: [100, downs], win: 0 }, you, 'escort');
    };
    expect(run(0).stars).toEqual([
      { on: true, name: 'Mission accomplished' },
      { on: true, name: 'VIP never downed' },
      { on: true, name: 'Won in half the time' },
    ]);
    expect(run(1).stars.map(x => x.on)).toEqual([true, false, true]);
  });
  it('boss: the Dictator beaten pays XP.DICTATOR and its own stars; a defeat neither', () => {
    const run = (score: [number, number]) => {
      const p = createProfile(mem());
      const ev = createXpEvents(createRun(p), p);
      ev.snap(snap(600), you);
      ev.snap(snap(400), you);
      return { s: ev.end({ ...end(0), score, win: score[0] ? 0 : 1 }, you, 'boss'), p };
    };
    const won = run([1, 0]);
    expect(won.s.stars).toEqual([
      { on: true, name: 'The Dictator falls' },
      { on: true, name: 'Won in half the time' },
      { on: true, name: 'Two falls at most' },
    ]);
    expect(won.s.lines.find(l => l.deed == 'dictator')?.xp).toBe(XP.DICTATOR);
    expect(won.p.xp()).toBe(XP.MATCH + XP.WIN + XP.DICTATOR + 3 * XP.STAR);
    const lost = run([0, 1]);
    expect(lost.s.stars.map(x => x.on)).toEqual([false, false, false]);
    expect(lost.s.lines.some(l => l.deed == 'dictator')).toBe(false);
  });
  it.each([
    ['jarl', 'The Jarl'],
    ['dreadnought', 'The Dreadnought'],
  ] as const)(
    'the %s beaten is named, pays a won match and his stars, never the Dictator’s XP',
    (chief, name) => {
      const p = createProfile(mem());
      const ev = createXpEvents(createRun(p), p);
      ev.snap(snap(480), you);
      ev.snap(snap(300), you);
      const won = ev.end({ ...end(0), score: [1, 0], win: 0 }, you, 'boss', chief);
      expect(won.stars).toEqual([
        { on: true, name: `${name} falls` },
        { on: true, name: 'Won in half the time' },
        { on: true, name: 'Two falls at most' },
      ]);
      expect(won.lines.find(l => l.label == `${name} beaten`)?.xp).toBe(0);
      expect(won.lines.some(l => l.deed == 'dictator')).toBe(false);
      expect(p.xp()).toBe(XP.MATCH + XP.WIN + 3 * XP.STAR);
    },
  );
  it('names every boss from one table, the one to come with them', () => {
    expect(STAR_NAMES.boss[0]).toBe('The Dictator falls');
    expect(STAR_NAMES.kazehime[0]).toBe('Kazehime falls');
    expect(beaten('kazehime')).toBe('Kazehime beaten');
  });
  it('a ctf end message that carries a win is still ctf: the room mode decides', () => {
    const p = createProfile(mem());
    const ev = createXpEvents(createRun(p), p);
    ev.snap(snap(300), you);
    ev.snap(snap(200), you);
    expect(ev.end({ ...end(1), win: 0 }, you, 'ctf').stars[2].name).toBe('Own capture');
  });
  it('a fast win without a capture earns the clock star', () => {
    const p = createProfile(mem());
    const ev = createXpEvents(createRun(p), p);
    ev.snap(snap(300), you);
    ev.snap(snap(200), you);
    expect(ev.end(end(0), you).stars.map(x => x.on)).toEqual([true, true, false]);
  });
});

describe('the rank line', () => {
  it('says where the bar stands between two thresholds', () => {
    expect(barText(standing(1340))).toBe('1340 / 1800 XP to Lieutenant');
    expect(barText(standing(6500))).toBe('6500 XP: top rank');
  });
});
