// The ninja's weapons but the bow, less deadly (the user, 2026-12-24): his katana takes a share of a
// cut's hp, the marine's all of it, and the half points it leaves count toward the next hit.
import { describe, expect, it } from 'vitest';
import { SWORD, match, swing } from '../../../test/weapon';
import { CUTS, NINJA_BLADE } from '../constants/blade';
import { NADE_HP } from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { personaOf } from '../bot/persona';
import { NINJA_FRAIL, ROLE } from '../kit';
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
  it('cut for NINJA_BLADE of the hp, the half points kept; the marine’s katana takes it all', () => {
    const { hp } = CUTS[CUT.THRUST];
    const share = [1, 2, 3].map(k => Math.floor(k * hp * NINJA_BLADE));
    expect(share).toEqual([1, 3, 4]);
    expect(thrusts(ROLE.NINJA, 3)).toEqual(share);
    expect(thrusts(ROLE.MARINE, 3)).toEqual([hp, 2 * hp, 3 * hp]);
  });

  it('leave a fresh foe half his health after the hook and its sickle; the full draw still kills', () => {
    expect(HOOK_HP + HOOK_CUT.hp).toBeLessThanOrEqual(HP_MAX / 2);
    expect(BOMB_HP).toBeLessThan(NADE_HP);
    expect(ARROW_HP).toEqual([2, 4, Infinity]);
  });
});

describe('a ninja hit by an enemy', () => {
  it('loses NINJA_FRAIL times the hp, the fraction kept toward the next; his own blast as it is', () => {
    const m = match();
    m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role: ROLE.NINJA }));
    m.put(m.bob, 2);
    const [bob, cy] = [m.bob, m.cy].map(c => m.room['peers'].get(c)!);
    const lost = [1, 2, 3, 4].map(() => {
      m.room.harm(bob, 1, cy);
      return HP_MAX - m.state(m.bob).hp;
    });
    expect(lost).toEqual([1, 2, 3, 4].map(k => Math.floor(k * NINJA_FRAIL)));
    m.room.harm(bob, 1, bob);
    expect(HP_MAX - m.state(m.bob).hp).toBe(6);
  });

  it('is hooked for no more than leaves him his last point', () => {
    const m = match();
    const q = (hp: number) => ({ ...m.state(m.bob), hp, armor: 0 });
    expect([1, 2, 3].map(hp => gripHp(q(hp), undefined, NINJA_FRAIL))).toEqual([0, 1, 1]);
    // 0.9 of a point already on him: the hook's 1.25 would take his last two.
    expect(gripHp(q(2), undefined, NINJA_FRAIL, 1.8)).toBe(0);
  });

  it('is missed less by the bots than another class', () => {
    for (const skill of [0, 4, 7]) {
      const { fail, failNinja } = personaOf(0, skill);
      expect(failNinja).toBeLessThan(fail);
    }
    expect(personaOf(0, 4).failNinja).toBeCloseTo(0.4, 9);
  });
});
