// The uprising played to its end in the insurgent city, in the real room (docs/UPRISING.md): a recruit of each
// class walks from his garrison to each relay by the streets, his inputs alone moving him, breaks it with his
// own blows, and the gate opens on the third; the leader, whom it held till then, comes out to the square, and
// his death wins. The rebels are out of it: what is proved is the way, not the fight.
import { describe, expect, it } from 'vitest';
import { input, join, ticks } from '../../../test/room';
import { ATTACKERS } from '../assassination/data';
import { TICK_HZ } from '../constants/core';
import { ROLE } from '../kit';
import { navOf, path } from '../nav';
import { Room } from '../room';
import { KEY } from '../types';
import { RELAYS } from '../uprising/data';
import { build } from '../world';
import type { Vec3 } from './data';
import { REVOLT, REVOLT_KEY } from './level';
import { PLACES } from './places';

/** The city with no leap linked: the ways on foot. */
const plain = build({ ...REVOLT, jumps: [] });
/** Where each relay is struck from, and the way he looks. */
const FEET: [Vec3, yaw: number][] = [
  [[-35.2, 2.4, 1], Math.PI / 2],
  [[0, 0, -35.5], 0],
  [[31, 3.6, -0.6], 0],
];
const CLASSES = { marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER };

describe('the insurgent city, played to its end', () => {
  it.each(Object.entries(CLASSES))(
    'by a %s',
    (_, role) => {
      const room = new Room(
        {
          map: REVOLT_KEY,
          mode: 'assassination',
          uprising: true,
          ranked: true,
          botRoles: { foes: [role, ROLE.MARINE, ROLE.NINJA] },
        },
        REVOLT,
      );
      const conn = join(room);
      const [man, boss, ...rebels] = room.players().sort((a, b) => a.since - b.since);
      Object.assign(man.info, { role, rank: 1 });
      expect(rebels).toHaveLength(9);
      // Each at his post, standing, as the match starts; then out of it.
      ticks(room, 2);
      expect(rebels.every(p => p.state.ground && !p.state.down)).toBe(true);
      for (const p of rebels) {
        Object.assign(p.state, { down: 1, hp: 0 });
        p.felled = Infinity;
      }
      const { weak } = room.world;
      let seq = 0;
      const step = (keys: number, yaw: number) => {
        room.receive(conn, input(seq++, keys, yaw));
        room.tick();
      };
      const off = (p: { x: number; y: number; z: number }, [x, y, z]: readonly number[]) =>
        Math.hypot(p.x - x, p.y - y, p.z - z);
      /** On foot to `to`, planned afresh each half second; a hop where the way goes up a crate. */
      const walk = (to: Vec3) => {
        let way: Vec3[] = [];
        for (let t = 0; t < 60 * TICK_HZ && off(man.state, to) > 0.3; t++) {
          const { x, y, z, ground } = man.state;
          if (t % 30 === 0) {
            way = path(navOf(plain), plain, [x, y, z], to).map(s => s.to);
          }
          while (way.length > 1 && Math.hypot(way[0][0] - x, way[0][2] - z) < 0.3) {
            way.shift();
          }
          const [gx, gy, gz] = way[0];
          const hop = ground && gy > y + 0.6 && t % 20 < 4;
          step(KEY.FORWARD | (hop ? KEY.JUMP : 0), Math.atan2(x - gx, z - gz));
        }
        expect(
          off(man.state, to),
          `${man.state.x}, ${man.state.y}, ${man.state.z} to ${to}`,
        ).toBeLessThan(0.31);
      };
      expect(off(man.state, PLACES.start)).toBeLessThan(0.1);
      FEET.forEach(([foot, yaw], k) => {
        walk(foot);
        expect([weak![k].open, weak![RELAYS].open]).toEqual([false, false]);
        const hand = role === ROLE.MARINE ? KEY.FISTS : KEY.BLADE;
        for (let n = 0; n < 6 * TICK_HZ && !weak![k].open; n++) {
          step(hand | (n % 45 < 4 ? KEY.FIRE : 0), yaw);
        }
        expect(weak![k], `relay ${k}`).toMatchObject({ blows: 3, open: true });
        if (k < RELAYS - 1) {
          // Shut in to the last, whatever he heard.
          expect(off(boss.state, PLACES.leader)).toBeLessThan(2);
        }
      });
      expect(weak![RELAYS].open).toBe(true);
      for (let n = 0; n < 8 * TICK_HZ; n++) {
        step(0, 0);
      }
      expect(off(boss.state, PLACES.square)).toBeLessThan(2);
      expect(room.ctf.over).toBe(false);
      room.harm(boss, Infinity, man);
      step(0, 0);
      step(0, 0);
      expect(conn.texts.find(t => t.t === 'end')).toMatchObject({ win: ATTACKERS });
      // Well inside the ten minutes, each step a tick.
      expect(seq / TICK_HZ).toBeLessThan(180);
    },
    60_000,
  );
});
