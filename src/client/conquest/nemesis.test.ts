import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { RANK_MAX } from '../../shared/rank/data';
import { attack, begin, record, rulesOf, targets } from './state';
import { parse } from './store';
import { climbed, nemesisRules, pickNemesis, settleNemesis } from './nemesis';
import type { Conquest } from './types';

const foe = { name: 'Rex (bot)', role: ROLE.NINJA, rank: 4 };

describe('pickNemesis', () => {
  it('takes the id that downed the player most, the last of a tie', () => {
    expect(pickNemesis([3, 5, 3, 5, 3])).toBe(3);
    expect(pickNemesis([3, 5, 5, 3])).toBe(3);
    expect(pickNemesis([3, 5])).toBe(5);
    expect(pickNemesis([])).toBeUndefined();
  });
});

describe('the nemesis in the conquest', () => {
  it('is stored on a defeat, one rank up, and clamped', () => {
    const c = begin(ROLE.MARINE, 1, 3);
    expect(settleNemesis(c, false, { foe, slain: false }).nemesis).toEqual({ ...foe, rank: 5 });
    expect(climbed({ ...foe, rank: RANK_MAX }).rank).toBe(RANK_MAX);
  });

  it('climbs when he downs the player again, and waits through a win', () => {
    let c = settleNemesis(begin(ROLE.MARINE, 1, 3), false, { foe, slain: false });
    c = settleNemesis(c, false, { foe: c.nemesis, slain: false });
    expect(c.nemesis!.rank).toBe(6);
    expect(settleNemesis(c, true, { foe: undefined, slain: false }).nemesis).toEqual(c.nemesis);
  });

  it('is cleared once slain, even in a defeat', () => {
    const c = settleNemesis(begin(ROLE.MARINE, 1, 3), false, { foe, slain: false });
    expect(settleNemesis(c, true, { slain: true }).nemesis).toBeUndefined();
    expect(settleNemesis(c, false, { foe, slain: true }).nemesis).toBeUndefined();
  });

  it('is saved, validated, and an older save loads without him', () => {
    const c = settleNemesis(begin(ROLE.MARINE, 1, 3), false, { foe, slain: false });
    expect(parse(JSON.parse(JSON.stringify(c)))?.nemesis).toEqual(c.nemesis);
    const bad = JSON.parse(JSON.stringify(c));
    bad.nemesis.rank = 99;
    expect(parse(bad)?.nemesis).toBeUndefined();
    const old = JSON.parse(JSON.stringify(c));
    delete old.nemesis;
    expect(parse(old)?.nemesis).toBeUndefined();
  });

  it('reaches the rules only when his class is among the foes', () => {
    const c: Conquest = { ...begin(ROLE.MARINE, 1, 3), nemesis: foe };
    expect(nemesisRules(c, [ROLE.NINJA, ROLE.HUNTER])).toEqual({ nemesis: foe });
    expect(nemesisRules(c, [ROLE.HUNTER])).toEqual({});
    expect(nemesisRules(c, undefined)).toEqual({});
    const fight = attack(c, targets(c)[0]);
    const rules = rulesOf(fight)!;
    expect(rules.nemesis === undefined || rules.botRoles?.foes?.includes(foe.role)).toBe(true);
    expect(record(fight, true).nemesis).toEqual(foe);
  });
});
