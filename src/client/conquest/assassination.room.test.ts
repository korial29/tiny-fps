// A conquest assassination match in the room (rulesOf() of a rival's attack): the human is on the
// attackers' team and the officer is a defending bot, whatever the bots' count and the join order.
import { describe, expect, it } from 'vitest';
import { ATTACKERS, DEFENDERS } from '../../shared/assassination/data';
import { ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { Room } from '../../shared/room';
import { join, roster, ticks } from '../../../test/room';
import { BOTS, CAPITAL, NEUTRAL, TERRITORIES } from './data';
import { attack, begin, rulesOf } from './state';

const assassinationRules = (bots: number) => {
  for (let seed = 0; seed < 200; seed++) {
    const c = begin(ROLE.MARINE, 0, seed);
    const t = TERRITORIES.find(
      x => c.owners[x.id] != NEUTRAL && c.owners[x.id] != c.role && CAPITAL[c.owners[x.id]] != x.id,
    )!;
    const a = attack({ ...c, offered: [t.id] }, t.id);
    if (a.pending?.mode == 'assassination') {
      return { ...rulesOf(a)!, bots };
    }
  }
  throw new Error('no assassination draw');
};

describe('conquest assassination in the room', () => {
  for (const bots of new Set(BOTS.assassination)) {
    it(`puts the human on the attackers and the officer among the bots at ${bots} bots`, () => {
      const room = new Room({ ...assassinationRules(bots), map: undefined }, ROOFTOPS);
      const human = join(room, 'me');
      ticks(room, 4);
      const r = roster(human);
      const me = r.players.find(p => p.id == r.you)!;
      expect(me.team).toBe(ATTACKERS);
      const officer = r.players.find(p => p.id == r.officer)!;
      expect(officer.team).toBe(DEFENDERS);
      expect(room.players().find(p => p.info.id == officer.id)!.bot).toBeTruthy();
    });
  }
});
