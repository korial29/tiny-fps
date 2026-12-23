// The wait and the place a player put down comes back at (the user, 2026-12-23): 10 s in capture the
// flag and deathmatch, and in capture the flag at random in his camp, far from the flag.
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/room';
import { TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { MAPS, mapOf } from '../maps';
import type { GameMode } from '../mode';
import { canStand } from '../physics/collision';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { build } from '../world';
import { campsOf } from './camp';
import { CAMP_RING, RESPAWN_DOWN } from './data';

const setup = (mode: GameMode, map = 'highline') => {
  const room = new Room({ mode, map, bots: 0 });
  const conn = join(room, 'me');
  join(room, 'foe');
  const me = room.players()[0];
  let seq = 0;
  /** Puts him down, then the ticks until he is up. */
  const fall = () => {
    room.harm(me, Infinity);
    let n = 0;
    do {
      room.tick();
      room.receive(conn, encodeInput({ seq: seq++, keys: 0, yaw: 0, pitch: 0 }));
      n++;
    } while (me.state.down && n < 20 * TICK_HZ);
    return n;
  };
  return { room, me, fall };
};

describe('the wait of a player put down', () => {
  it.each(['ctf', 'deathmatch'] as const)('is RESPAWN_DOWN in %s', mode => {
    const { fall } = setup(mode);
    expect(RESPAWN_DOWN).toBe(10);
    expect(fall()).toBe(RESPAWN_DOWN * TICK_HZ);
    expect(fall()).toBe(RESPAWN_DOWN * TICK_HZ);
  });

  it('stays DOWN_TICKS in king of the hill', () => {
    expect(setup('zone').fall()).toBe(DOWN_TICKS);
  });
});

describe('the camp of capture the flag', () => {
  const cases = Object.keys(MAPS).flatMap(map =>
    [undefined, 1, 2, 3].map(seed => [map, seed] as const),
  );
  it.each(cases)('has several places, far from the flag, on %s (seed %s)', (map, seed) => {
    const w = build(mapOf(map, 'ctf', seed));
    campsOf(w).forEach((camp, k) => {
      const [own, foe] = [w.def.teams[k].base, w.def.teams[1 - k].base];
      expect(camp.length).toBeGreaterThanOrEqual(6);
      for (const [x, y, z] of camp) {
        const d = Math.hypot(x - own[0], z - own[2]);
        expect(d).toBeGreaterThanOrEqual(CAMP_RING[0]);
        expect(d).toBeLessThanOrEqual(CAMP_RING[1]);
        expect(d).toBeLessThan(Math.hypot(x - foe[0], z - foe[2]));
        expect(canStand({ x, y, z }, w)).toBe(true);
      }
    });
  });

  it('brings a player back at random, away from his flag', () => {
    const { room, me, fall } = setup('ctf');
    const [bx, , bz] = room.world.def.teams[me.info.team].base;
    const places = new Set<string>();
    for (let k = 0; k < 6; k++) {
      fall();
      expect(Math.hypot(me.state.x - bx, me.state.z - bz)).toBeGreaterThan(CAMP_RING[0] - 1);
      places.add(`${me.state.x} ${me.state.z}`);
    }
    expect(places.size).toBeGreaterThan(2);
  });
});
