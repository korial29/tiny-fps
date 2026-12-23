// The wait and the place a player put down comes back at (the user, 2026-12-23): 10 s in capture the
// flag and deathmatch, and in capture the flag at random in his camp, far from the flag.
import { describe, expect, it } from 'vitest';
import { ARENA, join } from '../../../test/room';
import { TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { MAPS, mapOf } from '../maps';
import type { GameMode } from '../mode';
import { canStand } from '../physics/collision';
import { encodeInput } from '../protocol/input';
import { Room } from '../room';
import { board } from '../rover/seats';
import { MODE, NOBODY } from '../types';
import { build } from '../world';
import type { WorldDef } from '../world';
import { campsOf } from './camp';
import { CAMP_RING, RESPAWN_DOWN } from './data';

const setup = (mode: GameMode, def?: WorldDef) => {
  const room = new Room({ mode, map: 'highline', bots: 0 }, def);
  const conn = join(room, 'me');
  join(room, 'foe');
  const me = room.players()[0];
  let seq = 0;
  const step = () => {
    room.tick();
    room.receive(conn, encodeInput({ seq: seq++, keys: 0, yaw: 0, pitch: 0 }));
  };
  /** Puts him down, then the ticks until he is up. */
  const fall = () => {
    room.harm(me, Infinity);
    let n = 0;
    do {
      step();
      n++;
    } while (me.state.down && n < 20 * TICK_HZ);
    return n;
  };
  return { room, me, fall, step };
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

describe('a fall into the void', () => {
  /** Drops him under the map's kill floor, off every roof. */
  const over = ({ room, me }: ReturnType<typeof setup>) =>
    Object.assign(me.state, { x: 900, y: room.world.def.floor + 0.05, z: 900, mode: MODE.AIR });

  it('is a death in capture the flag: the flag stays above, he waits and comes back far from his', () => {
    const s = setup('ctf');
    const { room, me, step } = s;
    step();
    const [own, foe] = [me.info.team, 1 - me.info.team].map(t => room.world.def.teams[t].base);
    const [x, y, z] = foe;
    Object.assign(me.state, { x, y, z });
    step();
    expect(room.ctf.carrying(me.info.id)).toBe(1 - me.info.team);
    over(s);
    let n = 0;
    while (!me.state.down && n++ < 60) {
      step();
    }
    expect(me.state.down).toBeGreaterThan(0);
    expect(room.ctf.carrying(me.info.id)).toBe(-1);
    const flag = room.ctf.flags[1 - me.info.team];
    expect(Math.hypot(flag.x - x, flag.y - y, flag.z - z)).toBeLessThan(2);
    let wait = 0;
    while (me.state.down && wait++ < 20 * TICK_HZ) {
      expect(me.state.y).toBeCloseTo(room.world.def.floor, 3);
      step();
    }
    expect(wait).toBe(RESPAWN_DOWN * TICK_HZ);
    expect(Math.hypot(me.state.x - own[0], me.state.z - own[2])).toBeGreaterThan(CAMP_RING[0] - 1);
  });

  it('brings him back at once in the other modes', () => {
    const s = setup('zone');
    s.step();
    over(s);
    for (let k = 0; k < 30; k++) {
      s.step();
      expect(s.me.state.down).toBe(0);
    }
    expect(s.me.state.y).toBeGreaterThan(s.room.world.def.floor + 1);
  });

  it('puts down who was aboard a rover that went under', () => {
    const { room, me, step } = setup('ctf', { ...ARENA, rovers: [[10, 1, 5, 0]] });
    step();
    const r = room.rovers[0];
    board(me.state, r, 0);
    Object.assign(r, { x: 900, z: 900, y: room.world.def.floor + 0.05, vy: -5 });
    let n = 0;
    while (!me.state.down && n++ < 120) {
      step();
    }
    expect(me.state.down).toBeGreaterThan(0);
    expect(me.state.mode).not.toBe(MODE.RIDE);
    expect(room.rovers[0].driver).toBe(NOBODY);
    expect(room.rovers[0].x).not.toBe(900);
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
