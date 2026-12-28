// A conquest assassination match in the room (rulesOf() of a rival's attack), the night
// infiltration: the human alone, the officer and his guards of the territory's holder. Played on the
// tests' fort (test/fort.ts).
import { describe, expect, it } from 'vitest';
import { ATTACKERS, DEFENDERS } from '../../shared/assassination/data';
import { ROLE } from '../../shared/kit';
import { GARRISON } from '../../shared/infiltration/data';
import { Room } from '../../shared/room';
import { FORT_WORLD } from '../../../test/fort';
import { join, roster, ticks } from '../../../test/room';
import { CAPITAL, NEUTRAL, TERRITORIES } from './data';
import { attack, begin, rulesOf } from './state';

const assassinationRules = () => {
  for (let seed = 0; seed < 200; seed++) {
    const c = begin(ROLE.MARINE, 0, seed);
    const t = TERRITORIES.find(
      x => c.owners[x.id] != NEUTRAL && c.owners[x.id] != c.role && CAPITAL[c.owners[x.id]] != x.id,
    )!;
    const a = attack({ ...c, offered: [t.id] }, t.id);
    if (a.pending?.mode == 'assassination') {
      return rulesOf(a)!;
    }
  }
  throw new Error('no assassination draw');
};

describe('conquest assassination in the room', () => {
  it('puts the human alone against the officer and his guards, of the holder’s class', () => {
    const rules = assassinationRules();
    const room = new Room({ ...rules, map: undefined }, FORT_WORLD);
    const human = join(room, 'me');
    ticks(room, 4);
    const r = roster(human);
    const me = r.players.find(p => p.id == r.you)!;
    expect(me.team).toBe(ATTACKERS);
    const blue = r.players.filter(p => p.team == DEFENDERS);
    expect([r.players.length, blue.length]).toEqual([1 + GARRISON, GARRISON]);
    expect(new Set(blue.map(p => p.role))).toEqual(new Set(rules.botRoles!.foes));
    const officer = r.players.find(p => p.id == r.officer)!;
    expect(officer.team).toBe(DEFENDERS);
    expect(room.players().find(p => p.info.id == officer.id)!.bot).toBeTruthy();
  });
});
