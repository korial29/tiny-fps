// The palace's fight in the conquest (the user, 2026-12-19): opened once every territory is held,
// a boss match on the palace with the player's faction beside him, retried as often as wanted, and
// the conquest complete once the Dictator falls; kept by the store.
import { describe, expect, it } from 'vitest';
import { BOSS_MAP } from '../../shared/boss/data';
import { ROLE } from '../../shared/kit';
import { TERRITORIES } from './data';
import { held } from './enemy';
import { beaten, enterPalace, palaceOpen, palaceRules, recordPalace, triesOf } from './palace';
import { attack, begin, done, record, targets } from './state';
import { load, loadWins, parse, save, saveWin } from './store';
import type { Conquest } from './types';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

/** A conquest played to every territory held: attacks won, defences held. */
const won = (role: number = ROLE.MARINE): Conquest => {
  let c = begin(role, 3, 5);
  for (let i = 0; i < 400 && !done(c); i++) {
    c = c.phase == 'pick' ? record(attack(c, targets(c)[0]), true) : record(c, true);
  }
  return c;
};

describe('the palace', () => {
  for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
    it(`opens once every territory is held, a boss match with the faction's mates (role ${role})`, () => {
      const c = won(role);
      expect(done(c)).toBe(true);
      expect(palaceOpen(c)).toBe(true);
      const rules = palaceRules(c)!;
      expect(rules).toMatchObject({
        map: BOSS_MAP,
        mode: 'boss',
        ranked: true,
        bots: 8,
        maxPlayers: 12,
      });
      // Red is the player and 3 bots of his class; the guards are the boss mode's own draw.
      expect(rules.botRoles).toEqual({ mates: role });
      expect(rules.botRoles?.mates).not.toBe(ROLE.XENO);
    });
  }

  it('is shut before the 12th territory', () => {
    const c = begin(ROLE.NINJA, 2, 3);
    expect(palaceOpen(c)).toBe(false);
    expect(palaceRules(c)).toBeUndefined();
    expect(enterPalace(c)).toBe(c);
  });

  it('counts a try before the fight: a reload mid-fight finds a defeat and offers the retry', () => {
    const c = enterPalace(won());
    expect(triesOf(c)).toBe(1);
    expect(beaten(c)).toBe(false);
    const again = load(
      (() => {
        const m = memory();
        save(c, m);
        return m;
      })(),
    )!;
    expect(again.palace).toEqual({ tries: 1, won: false });
  });

  it('leaves the conquest won after a defeat, every territory kept, and may be retried', () => {
    const c0 = won();
    const c = recordPalace(enterPalace(c0), false);
    expect(done(c)).toBe(true);
    expect(held(c, c.role)).toHaveLength(TERRITORIES.length);
    expect(c.owners).toEqual(c0.owners);
    expect(palaceOpen(c)).toBe(true);
    expect(beaten(c)).toBe(false);
    const twice = recordPalace(enterPalace(c), false);
    expect(triesOf(twice)).toBe(2);
    expect(palaceRules(twice)).toEqual(palaceRules(c0));
  });

  it('completes the conquest on a win, keeps its stars, and the store keeps it', () => {
    const c = recordPalace(enterPalace(won()), true, 0b011);
    expect(beaten(c)).toBe(true);
    expect(palaceOpen(c)).toBe(false);
    expect(palaceRules(c)).toBeUndefined();
    expect(c.palace).toEqual({ tries: 1, won: true, stars: 0b011 });
    // A later result changes nothing.
    expect(recordPalace(c, false)).toBe(c);
    const m = memory();
    save(c, m);
    expect(load(m)?.palace).toEqual({ tries: 1, won: true, stars: 0b011 });
  });

  it('drops a palace record from a save that is not done, or a broken one', () => {
    const c = begin(ROLE.MARINE, 2, 4);
    expect(parse({ ...c, palace: { tries: 1, won: true } })?.palace).toBeUndefined();
    expect(parse({ ...won(), palace: { tries: 'x', won: true } })?.palace).toBeUndefined();
  });

  it('remembers the factions that completed a conquest, apart from the conquest', () => {
    const m = memory();
    expect(loadWins(m)).toEqual([]);
    saveWin(ROLE.NINJA, m);
    saveWin(ROLE.NINJA, m);
    saveWin(ROLE.HUNTER, m);
    expect(loadWins(m)).toEqual([ROLE.NINJA, ROLE.HUNTER]);
    m.setItem('tiny-fps-conquest-won', '[99, "x"]');
    expect(loadWins(m)).toEqual([]);
  });
});
