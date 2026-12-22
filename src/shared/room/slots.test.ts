import { describe, expect, it } from 'vitest';
import { HARPOON } from '../constants/guns';
import { solid } from '../rover/geometry';
import { board } from '../rover/seats';
import { vacant } from '../rover/vacant';
import { SHIP } from '../ship/constants';
import { decodeSnapshot } from '../protocol/decode';
import { encodeSnapshot } from '../protocol/encode';
import { Room } from '../room';
import { KEY, MODE } from '../types';
import type { WorldDef } from '../world';
import { ARENA, input, join } from '../../../test/room';

const LOT: WorldDef = {
  ...ARENA,
  rovers: [
    [6, 1, 4, 0],
    [66, 1, 4, 0],
  ],
  ships: [
    [20, 1, 20, 0],
    [50, 1, 20, 0],
  ],
};
const slots = () => {
  const room = new Room({}, LOT);
  room.slots = true;
  room.fresh();
  return room;
};

describe('Room.slots: vehicles that come and go in fixed places', () => {
  it('leaves every slot empty: no body, no seat, no target, still through the ticks', () => {
    const room = slots();
    const a = join(room, 'Ann');
    const me = room.players()[0];
    Object.assign(me.state, { x: 4, y: 1, z: 4 });
    const was = room.rovers.map(r => ({ ...r }));
    expect(room.rovers.every(vacant)).toBe(true);
    expect(solid(room.rovers, me.state)).toEqual([]);
    expect(room.solids(me.state)).toEqual([]);
    expect(room.targets(0)).toEqual([]);
    expect(room.targets(1)).toEqual([]);
    room.receive(a, input(0, KEY.USE, 0));
    for (let k = 0; k < 60; k++) {
      room.tick();
    }
    expect(me.state.mode).not.toBe(MODE.RIDE);
    expect(room.rovers).toEqual(was);
  });

  it('keeps an empty slot over the wire, and tells it from a wreck', () => {
    const room = slots();
    Object.assign(room.rovers[1], { hp: 0, wreck: 3 });
    room.rovers[2].hp = 10;
    const s = decodeSnapshot(
      encodeSnapshot(
        { tick: 1, players: [], ...room.ctf.wire(), packs: 0, balls: [], rovers: room.rovers },
        [],
      ),
    )!;
    expect(s.rovers!.map(vacant)).toEqual([true, false, false, true]);
  });

  it('empties the slot once the wreck is gone, and moves no other', () => {
    const room = slots();
    join(room, 'Ann');
    room.rovers.forEach(r => (r.hp = 10));
    room.wreck(room.rovers[0], -1, 1);
    for (let k = 0; k < 301; k++) {
      room.tick();
    }
    expect(room.rovers.map(vacant)).toEqual([true, false, false, false]);
  });

  it('keeps a seated crew behind its hull, which alone takes the hits', () => {
    const room = slots();
    join(room, 'Ann');
    join(room, 'Bob');
    const [ann, bob] = room.players();
    room.rovers[0].hp = 10;
    board(ann.state, room.rovers[0], 0);
    expect(room.harm(ann, 5, bob)).toBe(false);
    expect(ann.state.hp).toBeGreaterThan(0);
    room.hurt(room.rovers[0], 10, bob.info.id, bob.info.team);
    expect(ann.state.down).toBeGreaterThan(0);
  });

  it('loads a ship no missile, on its own pad or off it', () => {
    const room = slots();
    join(room, 'Ann');
    const [, , pad, far] = room.rovers;
    Object.assign(pad, { hp: 10, nades: 0 });
    Object.assign(far, { hp: 10, nades: 0, x: 35 });
    for (let k = 0; k < SHIP.RELOAD + 5; k++) {
      room.tick();
    }
    expect([pad.nades, far.nades]).toEqual([0, 0]);
  });

  it('steps no one whose mind is out of play, and plays the input of one who has a mind', () => {
    const room = slots();
    join(room, 'Ann');
    const { state, info } = room.players()[0];
    const at = [state.x, state.z];
    room.minds.set(info.id, () => null);
    room.tick();
    expect([state.x, state.z]).toEqual(at);
    room.minds.set(info.id, () => ({ keys: KEY.FORWARD, yaw: 0, pitch: 0 }));
    for (let k = 0; k < 30; k++) {
      room.tick();
    }
    expect(state.z).toBeLessThan(at[1] - 0.5);
  });

  it('lets a harpoon through a plating as Room.pierce says, one shot for one unless told', () => {
    const room = slots();
    join(room, 'Ann');
    const { info } = room.players()[0];
    // The enemy's car.
    const k = [0, 1].find(q => room.teamOf(room.rovers[q]) !== info.team)!;
    const r = room.rovers[k];
    r.hp = 10;
    room.plating = [4, 4];
    const harpoon = (power: number) => {
      const b = {
        id: 1,
        by: info.id,
        team: info.team,
        ...{ x: r.x, y: r.y, z: r.z + 2.4, dx: 0, dy: 0, dz: -1 },
        left: 50,
        burst: false,
        power,
      };
      room.fly(b, 1.5);
      return r.hp;
    };
    expect([1, 2, 3, 4].map(() => harpoon(HARPOON))).toEqual([10, 10, 10, 9]);
    room.pierce = 4;
    expect(harpoon(HARPOON)).toBe(8);
  });

  it('takes the whole of a blast on a hull, or the share Room.blasted leaves', () => {
    const lost = (share?: number) => {
      const room = slots();
      join(room, 'Ann');
      const { info } = room.players()[0];
      const r = room.rovers.find(q => room.teamOf(q) !== info.team)!;
      r.hp = 10;
      if (share) {
        room.blasted = [share, share];
      }
      room.boom([r.x, r.y + 1, r.z + 3], info.id, info.team);
      return 10 - r.hp;
    };
    expect(lost()).toBeGreaterThan(1);
    expect(lost(0.5)).toBeLessThan(lost());
    expect(lost(0.5)).toBeGreaterThan(0);
  });
});
