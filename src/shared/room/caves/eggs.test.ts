// The wall of eggs across the nest's way out (eggs.ts; the user, 2026-12-29), in the real caves: every weapon of every
// class breaks it, bare hands too; the way is shut before and open after; none of the nest's brood is left, nor comes.
import { describe, expect, it } from 'vitest';
import { act, die } from '../../../../test/caves';
import { peer } from '../../../../test/room';
import { CAVES } from '../../caves/level';
import { gatesOf, walled } from '../../caves/state';
import { PART } from '../../caves/types';
import { TICK_HZ } from '../../constants/core';
import { NADE } from '../../constants/guns';
import { ROLE } from '../../kit';
import { eyeHeight } from '../../physics';
import { encodeInput } from '../../protocol/input';
import { Room } from '../../room';
import { KEY } from '../../types';
import type { PlayerState } from '../../types';
import { setWeak } from '../../weak';
import { BLOWS } from '../../weak/data';
import type { Player } from '../shared';
import { alive, broodOf } from './body';
import { pelt } from './eggs';
import { readyCaves } from './ready';

/** In the nest, `role` with what he has found; nothing hurts him. */
const nest = (role: number, over: Partial<PlayerState> = {}) => {
  readyCaves();
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.NEST },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role }));
  const [man] = room.humans();
  act(room, man, KEY.FORWARD);
  Object.assign(man.state, over);
  return { room, conn, man };
};
let seq = 1000;
/** Before the wall, `off` metres from it, he uses `keys` on one egg after the other: the ticks it took, -1 past `most`. */
const breaks = (
  room: Room,
  man: Player,
  { keys, off, held }: { keys: number; off: number; held?: boolean },
  most = 60 * TICK_HZ,
): number => {
  for (let t = 0; t < most; t++) {
    const p = man.state;
    const e = room.world.weak!.find(s => !s.open);
    if (!e) {
      return t;
    }
    const { min, max } = e.weak;
    const mid = min.map((v, i) => (v + max[i]) / 2);
    Object.assign(p, { x: max[0] + off, y: 17, z: mid[2], vx: 0, vy: 0, vz: 0, hp: 8 });
    broodOf(room).forEach(b => Object.assign(b.state, { x: 0, z: 0, vx: 0, vz: 0 }));
    const [dx, dy] = [max[0] - p.x, mid[1] - p.y - eyeHeight(p)];
    seq = (seq + 1) & 0xffff;
    // Seven presses a second at most, unless its trigger is held.
    const fire = held || t % 8 === 0 ? KEY.FIRE : 0;
    const pitch = Math.max(-1.2, Math.min(1.2, Math.atan2(dy, -dx)));
    room.receive(man.conn, encodeInput({ seq, keys: keys | fire, yaw: Math.PI / 2, pitch }));
    room.tick();
  }
  return -1;
};

const { BLADE, RIFLE, FISTS } = KEY;
type How = Parameters<typeof breaks>[2];
/** With nothing found, his ammunition gone. */
const BARE = { blade: false, wield: false, ammo: -1, side: -1, rifle: -1, nades: 0, flak: -1 };
const hands: How = { keys: FISTS, off: 0.6 };
/** Each weapon of each class, and the seconds it takes at most. */
const WEAPONS: [name: string, role: number, how: How, most: number, over?: Partial<PlayerState>][] =
  [
    ['marine’s rifle', ROLE.MARINE, { keys: RIFLE, off: 3, held: true }, 6],
    ['marine’s pistol', ROLE.MARINE, { keys: 0, off: 3 }, 8],
    ['marine’s bare hands', ROLE.MARINE, hands, 25, BARE],
    ['ninja’s katana', ROLE.NINJA, { keys: BLADE, off: 0.8 }, 12],
    ['ninja’s bare hands', ROLE.NINJA, hands, 25, BARE],
    ['Hunter’s blades', ROLE.HUNTER, { keys: BLADE, off: 0.8 }, 12],
    ['Hunter’s pistol', ROLE.HUNTER, { keys: FISTS, off: 3 }, 8],
    ['Hunter’s wrist laser', ROLE.HUNTER, { keys: KEY.RAIL | KEY.RIFLE, off: 3, held: true }, 12],
    ['Hunter’s bare hands', ROLE.HUNTER, hands, 25, BARE],
  ];

/** The nest's brood up, wherever it is. */
const left = (room: Room) => broodOf(room).filter(p => alive(p) && !p.state.down);
/** He walks west through the throat for `n` ticks; where he gets, along x. */
const west = (room: Room, man: Player, n = 180): number => {
  Object.assign(man.state, { x: -13.5, y: 17, z: 3.8, yaw: Math.PI / 2, vx: 0, vy: 0, vz: 0 });
  for (let t = 0; t < n; t++) {
    man.state.hp = 8;
    act(room, man, KEY.FORWARD);
  }
  return man.state.x;
};

describe('the wall of eggs', () => {
  it.each(WEAPONS)('falls to a %s', { timeout: 60_000 }, (_, role, how, most, over) => {
    const { room, man } = nest(role, over);
    const t = breaks(room, man, how);
    expect(t).toBeGreaterThan(2 * TICK_HZ);
    expect(t / TICK_HZ).toBeLessThan(most);
  });

  it('loses most of its eggs to the ninja’s thirty shuriken, his katana for the rest', () => {
    const { room, man } = nest(ROLE.NINJA);
    breaks(room, man, { keys: FISTS, off: 3 }, 20 * TICK_HZ);
    expect(room.world.weak!.filter(e => e.open).length).toBeGreaterThanOrEqual(4);
    expect(breaks(room, man, { keys: BLADE, off: 0.8 })).toBeGreaterThan(0);
  });

  it('loses several of its eggs’ health to a grenade', () => {
    const { room, man } = nest(ROLE.MARINE);
    const { min, max } = room.world.weak![2].weak;
    room.balls.push({
      ...{ id: 1, by: man.info.id, x: max[0] + 0.3, y: 17.3, z: (min[2] + max[2]) / 2 },
      ...{ dx: 0, dy: 0, dz: -1, power: NADE, burst: true, left: 0, team: man.info.team },
    } as never);
    pelt(room);
    expect(room.world.weak!.filter(e => e.blows > 0).length).toBeGreaterThan(1);
  });

  it('shuts the way until the last has burst, to the feet and to the part', () => {
    const { room, man } = nest(ROLE.MARINE);
    expect(west(room, man)).toBeGreaterThan(-15.5);
    // Five of the six: his body still finds no way between.
    room.world.weak!.slice(0, 5).forEach((_, k) => setWeak(room.world, k, BLOWS.egg, true));
    expect(west(room, man)).toBeGreaterThan(-16.4);
    expect(gatesOf(room.world.caves)).toHaveLength(1);
    expect(room.world.caves!.part).toBe(PART.NEST);
    setWeak(room.world, 5, BLOWS.egg, true);
    act(room, man);
    expect(gatesOf(room.world.caves)).toHaveLength(0);
    expect(west(room, man, 260)).toBeLessThan(-17.2);
    expect(room.world.caves!.part).toBe(PART.ASCENT);
  });

  it('leaves none of the nest’s brood, up or to come, after a death either', () => {
    const { room, conn, man } = nest(ROLE.MARINE);
    // In the middle of the nest until its fights are on.
    for (let t = 0; t < 12 * TICK_HZ && left(room).length < 2; t++) {
      Object.assign(man.state, { x: -8, y: 17.1, z: 3, vx: 0, vy: 0, vz: 0, hp: 8, lock: 0 });
      act(room, man);
    }
    expect(left(room).length).toBeGreaterThanOrEqual(2);
    room.world.weak!.forEach((_, k) => setWeak(room.world, k, BLOWS.egg, true));
    act(room, man);
    act(room, man);
    expect(left(room)).toEqual([]);
    expect(conn.texts.filter(m => m.t === 'frag' && m.by === man.info.id)).toEqual([]);
    const calm = (n: number) => {
      for (let t = 0; t < n; t++) {
        Object.assign(man.state, { x: -8, y: 17.1, z: 3, vx: 0, vy: 0, vz: 0 });
        act(room, man);
        expect(left(room)).toEqual([]);
      }
    };
    calm(20 * TICK_HZ);
    die(room, man);
    expect([room.world.caves!.part, walled(room.world.caves!)]).toEqual([PART.NEST, false]);
    calm(20 * TICK_HZ);
  });

  it('keeps the blows an egg took over his death', () => {
    const { room, man } = nest(ROLE.MARINE);
    breaks(room, man, { keys: RIFLE, off: 3, held: true }, 45);
    const was = room.world.weak!.map(e => e.blows);
    expect(was.some(n => n > 0)).toBe(true);
    die(room, man);
    expect(room.world.weak!.map(e => e.blows)).toEqual(was);
    expect(room.ctf.wire().caves!.eggs).toEqual(was);
  });
});
