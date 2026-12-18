import { describe, expect, it } from 'vitest';
import { XP } from '../../shared/rank/data';
import { FLAG } from '../../shared/types';
import type { PlayerState, Snapshot } from '../../shared/types';
import { createXpEvents, outcomeOf } from './events';
import { createRun } from './run';
import { createProfile } from './store';

const mem = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};
const flag = (state: number, by = 0, x = 0, z = 0) => ({ state, by, x, y: 0, z, left: 0 });
const snap = (flags: [unknown, unknown], players: Partial<PlayerState>[] = []) =>
  ({ flags, players, score: [0, 0] }) as unknown as Snapshot;
const you = { id: 1, team: 0 };

const setup = () => {
  const p = createProfile(mem());
  const run = createRun(p);
  return { p, run, ev: createXpEvents(run, p) };
};

describe('the own deeds', () => {
  it('counts the own frags on enemies only', () => {
    const { p, ev } = setup();
    const team = (id: number) => (id == 5 ? 1 : id == 6 ? 0 : undefined);
    ev.frag({ t: 'frag', by: 1, who: 5, how: 0, n: 1 }, you, team);
    ev.frag({ t: 'frag', by: 1, who: 6, how: 0, n: 1 }, you, team);
    ev.frag({ t: 'frag', by: 2, who: 5, how: 0, n: 1 }, you, team);
    ev.frag({ t: 'frag', by: 1, who: 99, how: 0, n: 2 }, you, team);
    expect(p.xp()).toBe(2 * XP.FRAG);
  });

  it('pays the nemesis slain on top of the frag', () => {
    const { p, run, ev } = setup();
    const team = () => 1;
    ev.frag({ t: 'frag', by: 1, who: 5, how: 0, n: 1 }, you, team, id => id == 5);
    expect(p.xp()).toBe(XP.FRAG + XP.NEMESIS);
    expect(run.count('nemesis')).toBe(1);
    expect(XP.NEMESIS).toBe(50);
    ev.frag({ t: 'frag', by: 1, who: 6, how: 0, n: 2 }, you, team, id => id == 5);
    expect(run.count('nemesis')).toBe(1);
  });

  it('gives a capture to the carrier, a return to who stands by the flag', () => {
    const { p, ev } = setup();
    const carried = snap([flag(FLAG.HOME), flag(FLAG.CARRIED, 1)]);
    ev.beat({ kind: 'capture', team: 0 }, carried, snap([flag(FLAG.HOME), flag(FLAG.HOME)]), you);
    ev.beat(
      { kind: 'capture', team: 0 },
      snap([flag(FLAG.HOME), flag(FLAG.CARRIED, 2)]),
      carried,
      you,
    );
    expect(p.xp()).toBe(XP.CAPTURE);
    const dropped = snap([flag(FLAG.DROPPED, 0, 10, 10), flag(FLAG.HOME)]);
    const near = snap([flag(FLAG.HOME), flag(FLAG.HOME)], [{ id: 1, x: 11, z: 10 }]);
    const far = snap([flag(FLAG.HOME), flag(FLAG.HOME)], [{ id: 1, x: 40, z: 10 }]);
    ev.beat({ kind: 'return', flag: 0 }, dropped, far, you);
    expect(p.xp()).toBe(XP.CAPTURE);
    ev.beat({ kind: 'return', flag: 0 }, dropped, near, you);
    expect(p.xp()).toBe(XP.CAPTURE + XP.RETURN);
  });

  it('counts the waves held, and the last one when the survivors win', () => {
    const { p, ev } = setup();
    [0, 1, 2, 3].forEach(n => ev.wave(n));
    expect(p.xp()).toBe(2 * XP.WAVE);
    const sum = ev.end({ t: 'end', score: [0, 0], players: [], wave: 3, lost: false }, you);
    expect(sum.lines.map(l => l.deed)).toEqual(['wave', 'match', 'win', 'star1', 'star2', 'star3']);
    // Nobody fell: the three stars of survival.
    expect(sum.total).toBe(3 * XP.WAVE + XP.MATCH + XP.WIN + 3 * XP.STAR);
  });

  it('reads the result by mode', () => {
    const base = { t: 'end' as const, players: [] };
    expect(outcomeOf({ ...base, score: [2, 1] }, you)).toBe('win');
    expect(outcomeOf({ ...base, score: [2, 1] }, { id: 1, team: 1 })).toBe('loss');
    expect(outcomeOf({ ...base, score: [1, 1] }, you)).toBe('draw');
    expect(outcomeOf({ ...base, score: [0, 0], top: [1] }, you)).toBe('win');
    expect(outcomeOf({ ...base, score: [0, 0], top: [1, 2] }, you)).toBe('draw');
    expect(outcomeOf({ ...base, score: [0, 0], top: [2] }, you)).toBe('loss');
    expect(outcomeOf({ ...base, score: [0, 0], lost: true }, you)).toBe('loss');
  });

  it('starts the counts again on a new match', () => {
    const { run, ev } = setup();
    ev.frag({ t: 'frag', by: 1, who: 5, how: 0, n: 1 }, you, () => 1);
    ev.beat({ kind: 'start' }, undefined, snap([flag(0), flag(0)]), you);
    expect(run.count('frag')).toBe(0);
  });
});
