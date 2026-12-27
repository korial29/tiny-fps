// The ninja's weapons but the bow, less deadly (the user, 2026-12-24), but for his katana: it cuts as the
// marine's, in speed (2026-12-26) and in hp (2026-12-27).
import { describe, expect, it } from 'vitest';
import { SWORD, match, swing } from '../../../test/weapon';
import { CUTS } from '../constants/blade';
import { NADE_HP } from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { personaOf } from '../bot/persona';
import { ROLE } from '../kit';
import { gripHp } from '../room/hook';
import { CUT, KEY } from '../types';
import { ARROW_HP, BOMB_HP, HOOK_CUT, HOOK_HP } from './constants';

/** What `n` thrusts of a fighter of the class `role` take from a fresh foe, one after the other. */
const thrusts = (role: number, n: number): number[] => {
  const m = match();
  m.room.receive(m.cy, JSON.stringify({ t: 'body', body: 0, role }));
  return Array.from({ length: n }, () => {
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2, 0, { hp: m.state(m.bob).hp });
    swing(m, m.cy, KEY.FORWARD);
    return HP_MAX - m.state(m.bob).hp;
  });
};

describe('the ninja’s weapons', () => {
  it('cut for as much as the marine’s katana (the user, 2026-12-27)', () => {
    const { hp } = CUTS[CUT.THRUST];
    for (const role of [ROLE.NINJA, ROLE.MARINE]) {
      expect(thrusts(role, 3)).toEqual([hp, 2 * hp, 3 * hp]);
    }
  });

  it('leave a fresh foe half his health after the hook and its sickle; the full draw still kills', () => {
    expect(HOOK_HP + HOOK_CUT.hp).toBeLessThanOrEqual(HP_MAX / 2);
    expect(BOMB_HP).toBeLessThan(NADE_HP);
    expect(ARROW_HP).toEqual([2, 4, Infinity]);
  });
});

describe('a ninja hit by an enemy', () => {
  it('loses the hit’s hp and no more (the user, 2026-12-27)', () => {
    const m = match();
    m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role: ROLE.NINJA }));
    m.put(m.bob, 2);
    const [bob, cy] = [m.bob, m.cy].map(c => m.room['peers'].get(c)!);
    const lost = [1, 2, 3, 4].map(() => {
      m.room.harm(bob, 1, cy);
      return HP_MAX - m.state(m.bob).hp;
    });
    expect(lost).toEqual([1, 2, 3, 4]);
    m.room.harm(bob, 1, bob);
    expect(HP_MAX - m.state(m.bob).hp).toBe(5);
  });

  it('is hooked for no more than leaves him his last point, of a frailer class too', () => {
    const frail = 1.1;
    const m = match();
    const q = (hp: number) => ({ ...m.state(m.bob), hp, armor: 0 });
    expect([1, 2, 3].map(hp => gripHp(q(hp), undefined, frail))).toEqual([0, 1, 1]);
    // 0.9 of a point already on him: the hook's 1.1 would take his last two.
    expect(gripHp(q(2), undefined, frail, 1.8)).toBe(0);
  });

  it('is missed less by the bots than another class', () => {
    for (const skill of [0, 4, 7]) {
      const { fail, failNinja } = personaOf(0, skill);
      expect(failNinja).toBeLessThan(fail);
    }
    expect(personaOf(0, 4).failNinja).toBeCloseTo(0.4, 9);
  });
});
