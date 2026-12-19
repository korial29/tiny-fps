// A conquest escort match in the room (rulesOf() of an uprising): the human is on team 0, the
// escorts' (red), and the VIP is a bot of that team, whatever the bots' count. Highline, passed
// explicitly: the room's map follows the territory's, and ROOFTOPS has no route.
import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { Room } from '../../shared/room';
import { ESCORTS } from '../../shared/vip/data';
import { join, roster, ticks } from '../../../test/room';
import { lose, withTaken } from '../../../test/conquest';
import { BOTS } from './data';
import { rulesOf } from './state';

const escortRules = (bots: number) => {
  for (let seed = 0; seed < 300; seed++) {
    const c = lose(withTaken(seed, ['dust-basin']));
    if (c.pending?.kind == 'uprising' && c.pending.mode == 'escort') {
      return { ...rulesOf(c)!, bots };
    }
  }
  throw new Error('no escort draw');
};

describe('conquest escort in the room', () => {
  for (const bots of new Set(BOTS.escort)) {
    it(`puts the human on team 0 with the VIP, a bot of his, at ${bots} bots`, () => {
      const room = new Room(escortRules(bots), MAPS.highline);
      const human = join(room, 'me');
      ticks(room, 4);
      const r = roster(human);
      const me = r.players.find(p => p.id == r.you)!;
      expect(me.team).toBe(ESCORTS);
      const vip = r.players.find(p => p.id == r.vip)!;
      expect(vip.team).toBe(ESCORTS);
      expect(vip.id).not.toBe(me.id);
      expect(room.players().find(p => p.info.id == vip.id)!.bot).toBeTruthy();
    });
  }
});
