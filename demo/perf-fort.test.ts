// The perf page's infiltration (perf-fort.ts): the room it makes is conquest's, and lasts.
import { describe, expect, it } from 'vitest';
import { LIVES, GARRISON } from '../src/shared/infiltration/data';
import { WALL } from '../src/shared/fort/data';
import { mapOf } from '../src/shared/maps';
import { Room } from '../src/shared/room';
import { HOLDERS, infiltrationOf, keeper } from './perf-fort';

const of = (holder: string | null, map = 'fort') =>
  infiltrationOf(map, 'assassination', { holder, role: null, seed: 3 });

describe('perf infiltration', () => {
  it('is the fort in assassination alone', () => {
    expect(of('terran', 'highline')).toBeUndefined();
    expect(infiltrationOf('fort', 'ctf', { holder: null, role: null, seed: 3 })).toBeUndefined();
    expect(of(null)!.client.factions!.rival).toBe(HOLDERS.terran);
  });

  it('staffs the fort with the holder’s garrison, starts the player in the yard and keeps it open', () => {
    for (const holder of Object.keys(HOLDERS)) {
      const { rules, client } = of(holder)!;
      expect(rules).toMatchObject({ infiltration: true, ranked: true, map: 'fort' });
      expect(client.factions!.rival).toBe(HOLDERS[holder as keyof typeof HOLDERS]);
      const room = new Room(rules, mapOf('fort', 'assassination'));
      const me = { send: () => undefined };
      room.connect(me);
      room.receive(me, JSON.stringify({ t: 'join', name: 'perf' }));
      room.tick();
      const foes = room.players().filter(p => p.bot);
      expect(foes).toHaveLength(GARRISON);
      expect(new Set(foes.map(p => p.info.role))).toEqual(new Set([client.factions!.rival]));
      const sneak = room.ctf.sneak!;
      expect(sneak.lamps.length).toBeGreaterThan(0);
      const keep = keeper(3);
      const man = room.humans()[0].state;
      const inside = () => Math.abs(man.x) < WALL.half && Math.abs(man.z) < WALL.half;
      expect(inside()).toBe(false);
      keep(room, man);
      expect(inside()).toBe(true);
      // Left to walk, then put back in the yard only once he has been down.
      man.x = -60;
      keep(room, man);
      expect(inside()).toBe(false);
      keep(room, { ...man, down: 1 });
      keep(room, man);
      expect(inside()).toBe(true);
      for (let death = 0; death < LIVES * 2; death++) {
        sneak.die();
        keep(room, man);
      }
      expect(sneak.lives).toBe(LIVES);
      expect(room.ctf.over).toBe(false);
      room.stop();
    }
  });
});
