// The marine taken in `latched` (docs/CAVES.md "Scenes"): a real zombie of the room from his rise on, at once for a man
// who comes near, of no ambush, back with the checkpoint; and on the real map, his way round to where he was watched.
import { describe, expect, it } from 'vitest';
import { act, ambush, caves, die, walk } from '../../../../test/caves';
import { input, peer } from '../../../../test/room';
import { SCENE_TICKS, TAKEN } from '../../caves/data';
import { CAVES } from '../../caves/level';
import { PART } from '../../caves/types';
import type { SceneDef } from '../../caves/types';
import { TICK_HZ } from '../../constants/core';
import { ROLE } from '../../kit';
import { Room } from '../../room';
import { RISE, ZOMBIE_SPEED } from '../../survival/crawler/data';
import { isZombie } from '../../survival/crawler/kits';
import { KEY } from '../../types';
import type { Player } from '../shared';

const PLACE = [30, 1, 5] as const;
const latched: SceneDef = {
  kind: 'latched',
  part: PART.PIT,
  on: { min: [-50, 0, 35], max: [50, 5, 37] },
  path: [[...PLACE]],
};
const his = (room: Room): Player | undefined =>
  room.players().find(p => isZombie(p.info) && p.info.of === TAKEN.body);
const wait = (room: Room, man: Player, ticks: number) => {
  for (let k = 0; k < ticks; k++) {
    man.state.hp = 8;
    act(room, man);
  }
};

describe('the marine taken in the scene', () => {
  it('starts to rise where he lies, at his time, and is up as the scene ends', () => {
    const { room, man } = caves({ scenes: [latched] });
    walk(room, man, 36);
    wait(room, man, TAKEN.rise);
    expect(his(room)).toBeUndefined();
    act(room, man);
    const z = his(room)!;
    expect([z.state.x, z.state.y, z.state.z]).toEqual([...PLACE]);
    expect([z.state.yaw, z.info.role, z.info.tone]).toEqual([TAKEN.yaw, ROLE.MARINE, 0]);
    expect(z.state.rise).toBeGreaterThan(RISE * TICK_HZ - 3);
    expect(room.world.caves!.scene).toBe(0);
    wait(room, man, SCENE_TICKS.latched - TAKEN.rise);
    expect([room.world.caves!.scene, z.state.rise]).toEqual([-1, 0]);
    // One alone, and he comes.
    wait(room, man, 4 * TICK_HZ);
    expect(room.players().filter(p => p.bot)).toEqual([z]);
    expect(z.state.z).toBeGreaterThan(PLACE[2] + 4);
  });

  it('cuts the scene short for a man who comes near, and rises then', () => {
    const { room, man } = caves({ scenes: [latched] });
    walk(room, man, 36);
    wait(room, man, 200);
    Object.assign(man.state, { x: PLACE[0] - TAKEN.near + 0.5, z: PLACE[2] });
    act(room, man);
    expect(his(room)!.state.rise).toBeGreaterThan(RISE * TICK_HZ - 3);
    wait(room, man, TAKEN.over + 1);
    expect(room.world.caves!.scene).toBe(-1);
    wait(room, man, 200);
    expect(room.players().filter(p => p.bot)).toHaveLength(1);
  });

  it('is back at his place with a checkpoint, unless put down or left behind', () => {
    const { room, man } = caves({ scenes: [latched] });
    walk(room, man, 36);
    wait(room, man, SCENE_TICKS.latched + 2 * TICK_HZ);
    die(room, man);
    act(room, man);
    const z = his(room)!;
    expect(Math.hypot(z.state.x - PLACE[0], z.state.z - PLACE[2])).toBeLessThan(1);
    expect(z.state.rise).toBeFalsy();
    room.harm(z, Infinity);
    act(room, man);
    die(room, man);
    act(room, man);
    expect(his(room)).toBeUndefined();
    // Left alive, but behind: over.
    const other = caves({ scenes: [latched] });
    walk(other.room, other.man, 36);
    wait(other.room, other.man, SCENE_TICKS.latched);
    walk(other.room, other.man, 5);
    walk(other.room, other.man, 5);
    expect(other.room.world.caves!.part).toBe(PART.CRYSTALS);
    die(other.room, other.man);
    act(other.room, other.man);
    expect(his(other.room)).toBeUndefined();
  });

  it('holds no way on, and is not brought by a death before his scene', () => {
    const hold = ambush({ hold: true, count: 1 });
    const { room, man } = caves({ scenes: [latched], ambushes: [hold] });
    walk(room, man, 38);
    die(room, man);
    expect(his(room)).toBeUndefined();
    walk(room, man, 36);
    wait(room, man, TAKEN.rise + 2);
    walk(room, man, 30);
    room
      .players()
      .filter(p => p.bot && p !== his(room))
      .forEach(p => room.harm(p, Infinity));
    act(room, man);
    act(room, man);
    expect(his(room)!.state.down).toBe(0);
    expect(room.world.caves).toMatchObject({ held: false, done: 1 });
  });
});

describe('on the real ledge', () => {
  it('comes round to him where he watched, 64 m on foot', { timeout: 60_000 }, () => {
    const room = new Room(
      { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.TUNNELS },
      CAVES,
    );
    const conn = peer();
    room.connect(conn);
    room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role: ROLE.MARINE }));
    const [man] = room.humans();
    let seq = 1;
    const stand = (keys = 0) => {
      Object.assign(man.state, { x: 8.4, y: 4.75, z: 25.4, vx: 0, vy: 0, vz: 0, hp: 100 });
      room.receive(conn, input((seq = (seq + 1) & 0xffff), keys, 0));
      room.tick();
    };
    stand(KEY.FORWARD);
    for (let k = 0; k < SCENE_TICKS.latched; k++) {
      stand();
    }
    const z = his(room)!;
    const [x, y, at] = CAVES.caves!.scenes[0].path[0];
    expect(Math.hypot(z.state.x - x, z.state.y - y, z.state.z - at)).toBeLessThan(0.5);
    const far = () => Math.hypot(z.state.x - 8.4, z.state.z - 25.4, z.state.y - 4.75);
    let k = 0;
    for (; k < 60 * TICK_HZ && far() > 2.5 && !z.state.down; k++) {
      stand();
    }
    expect(z.state.down).toBe(0);
    expect(far(), `at ${z.state.x}, ${z.state.y}, ${z.state.z}`).toBeLessThan(2.5);
    expect(k / TICK_HZ).toBeGreaterThan(50 / ZOMBIE_SPEED);
  });
});
