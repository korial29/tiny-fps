// The plain the Dictator's guards fight on, the real one (docs/CAVES.md "The chief"; the user, 2026-12-30: "the fight must take place
// in the plain; the boss must stay at the same place in the middle; put ammunition and health in this arena").
import { describe, expect, it } from 'vitest';
import { act } from '../../../../test/caves';
import { chiefOf, guards, men } from '../../../../test/caves-chief';
import { peer } from '../../../../test/room';
import { outward } from '../../caves/arena';
import { SPECIAL, WHIRL } from '../../caves/chief/data';
import { BACK_IN, CHIEF, FOUND, KEEPS } from '../../caves/data';
import { CAVES } from '../../caves/level';
import { CLEFTS, inClearing } from '../../caves/outside.data';
import { CAVES_PLACES } from '../../caves/places';
import { spanAt } from '../../caves/layout';
import { onShip } from '../../caves/ship';
import { PART } from '../../caves/types';
import { ROLE } from '../../kit';
import { launch } from '../../plasma';
import { PLAYER_H } from '../../constants/core';
import { clear } from '../../physics/collision';
import { Room } from '../../room';
import { KEY } from '../../types';
import { build, hidden } from '../../world';
import type { Player } from '../shared';
import { readyCaves } from './ready';

readyCaves();
const ROLES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const { arena: plain } = CAVES_PLACES.ambushes.at(-1)!;
const arena = plain!;
const [CX, , CZ] = arena.at;
const supplies = CAVES_PLACES.supplies!;

const put = (p: Player, x: number, z: number, yaw = 0) =>
  Object.assign(p.state, { x, y: 35, z, vx: 0, vy: 0, vz: 0, yaw, down: 0, hp: 8 });
/** In the plain with their scene over, at (x, z). */
const there = (role: number, x: number, z: number) => {
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.ASCENT },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role }));
  const [man] = room.humans();
  Object.assign(room.ctf.caves!, { awake: true, played: 0xff });
  put(man, x, z);
  act(room, man);
  act(room, man);
  return { room, man };
};
/** His men are down, the third weapon found: he waits for nothing (LULL). */
const chiefAlone = (role: number) => {
  const all = there(role, CX - 12, CZ);
  all.room.world.caves!.found |= FOUND.third;
  men(all.room).forEach(g => all.room.harm(g, Infinity));
  act(all.room, all.man);
  return { ...all, chief: chiefOf(all.room), caves: all.room.ctf.caves! };
};

describe('the plain', () => {
  it.each(ROLES)('gives class %i nothing for a shot from outside it, his men up or not', role => {
    const from = [
      [63, 53],
      [CLEFTS.north[1][0], CLEFTS.north[1][1]],
      [CLEFTS.south[1][0], CLEFTS.south[1][1]],
    ];
    const { room, man } = there(role, CX - 14, CZ);
    const snipe = () => {
      const was = guards(room).map(g => g.state.hp);
      for (const [x, z] of from) {
        for (const g of guards(room)) {
          put(man, x, z);
          expect(outward(arena, man.state)).toBeGreaterThan(1);
          expect(room.harm(g, 3, man)).toBe(false);
          room.boom([g.state.x, 36, g.state.z], man.info.id, man.info.team);
          const yaw = Math.atan2(x - g.state.x, z - g.state.z);
          room.shoot(man, room.ticks, {
            ...launch(
              {
                ...man.state,
                x: g.state.x + 3 * Math.sin(yaw),
                z: g.state.z + 3 * Math.cos(yaw),
                yaw,
              },
              man.info.team,
            ),
            power: 5,
          });
          act(room, man);
        }
      }
      expect(guards(room).map(g => g.state.hp)).toEqual(was);
    };
    snipe();
    men(room).forEach(g => room.harm(g, Infinity));
    act(room, man);
    snipe();
  });

  it('holds them all, whatever way he leads them, and their chief at its centre while his men stand', () => {
    const { room, man } = there(ROLE.MARINE, CX - 14, CZ);
    const at = [
      [-15, 3],
      [-27, 1],
      [12, 9],
      [17, -2],
      [-9, -17],
      [-5, 10],
      [2, -9],
      [-25, 1],
    ];
    let most = 0;
    for (let k = 0; k < 60 * 64; k++) {
      const [e, s] = at[Math.floor(k / 240) % at.length];
      put(man, ...(inClearing(e, s) as [number, number]));
      act(room, man);
      for (const g of men(room)) {
        most = Math.max(most, outward(arena, g.state));
      }
      const { x, z } = chiefOf(room).state;
      expect([x, z]).toEqual([CX, CZ]);
    }
    expect(most).toBeLessThanOrEqual(KEEPS.hard + 0.01);
    expect(men(room)).toHaveLength(5);
  });

  it('holds the chief alone, his specials too, who is back at its centre between his attacks', () => {
    const { room, man, chief, caves } = chiefAlone(ROLE.MARINE);
    const at = [
      [-15, 3],
      [12, 9],
      [16, -2],
      [-5, 10],
      [-27, 1],
      [2, -9],
      [-10, -13],
    ];
    let [most, away, longest, started] = [0, 0, 0, 0];
    const seen = new Set<number>();
    for (let k = 0; k < 60 * 100; k++) {
      const [e, s] = at[Math.floor(k / 300) % at.length];
      put(man, ...(inClearing(e, s) as [number, number]));
      const was = caves.duel!.act;
      act(room, man);
      const { act: now } = caves.duel!;
      seen.add(now);
      if (now && !was) {
        started++;
        expect(outward(arena, man.state)).toBeLessThanOrEqual(1);
      }
      most = Math.max(most, outward(arena, chief.state));
      away = Math.hypot(chief.state.x - CX, chief.state.z - CZ) < 2 ? 0 : away + 1;
      longest = Math.max(longest, away);
    }
    expect(seen.size).toBe(4);
    expect(started).toBeGreaterThan(8);
    expect(most).toBeLessThanOrEqual(KEEPS.hard + 0.01);
    // A blow, one or two that follow it, or a whirl, and the way there and back.
    // 13 s was this schedule's luck: with the man's places shifted by 37 ticks, 24 times, the longest was 488 to 1091 ticks,
    // over 13 s in 10 of them, the same before the clearing's rocks were made tall and after (2026-12-31).
    expect(longest).toBeLessThan(60 * 19);
    expect(chief.state.hp).toBe(CHIEF.hp.marine);
  });

  it('hides nobody from the chief alone: he comes for him behind any rock', () => {
    const { room, man, chief } = chiefAlone(ROLE.MARINE);
    const spots: [number, number][] = [];
    for (let x = CX - 18; x <= CX + 18; x += 1.5) {
      for (let z = CZ - 14; z <= CZ + 14; z += 1.5) {
        if (
          outward(arena, { x, z }) < 0.85 &&
          spanAt(x, 35, z)?.[0] === 35 &&
          clear(room.world, x, z, 35.51, 35 + PLAYER_H) &&
          hidden(room.world, [CX, 36.6, CZ], [x, 36.2, z])
        ) {
          spots.push([x, z]);
        }
      }
    }
    expect(spots.length).toBeGreaterThan(5);
    for (const [x, z] of spots) {
      Object.assign(chief.state, { x: CX, z: CZ, swing: 0, stun: 0 });
      let near = Infinity;
      for (let k = 0; k < 60 * 12 && near > 5; k++) {
        put(man, x, z);
        act(room, man);
        near = Math.hypot(chief.state.x - x, chief.state.z - z);
      }
      expect(near, `${x}, ${z}`).toBeLessThanOrEqual(5);
    }
  });

  it('does not wait at its centre with no special that reaches him', () => {
    const { room, man, chief, caves } = chiefAlone(ROLE.MARINE);
    let near = Infinity;
    // A crescent was the last: the two others go 13 m.
    Object.assign(caves.plan, { last: SPECIAL.CRESCENT, struck: true, next: 0, away: false });
    for (let k = 0; k < 60 * 6; k++) {
      put(man, CX - 15, CZ);
      caves.plan.last = SPECIAL.CRESCENT;
      act(room, man);
      near = Math.min(near, Math.hypot(chief.state.x - man.state.x, chief.state.z - man.state.z));
    }
    expect(near).toBeLessThan(5);
  });

  it.each(ROLES)('leaves class %i room to flee his whirl from its centre, on every side', role => {
    for (let a = 0; a < 8; a++) {
      const { room, man, chief, caves } = chiefAlone(role);
      const way = (a * Math.PI) / 4;
      Object.assign(chief.state, { x: CX, z: CZ, swing: 0, stun: 0 });
      put(man, CX - 3.5 * Math.sin(way), CZ - 3.5 * Math.cos(way), way);
      Object.assign(caves.duel!, { act: SPECIAL.WHIRL, t: 0 });
      Object.assign(caves.plan, {
        last: SPECIAL.WHIRL,
        way,
        aim: way,
        turned: 0,
        spared: new Map(),
      });
      for (let k = 0; k < WHIRL.warn + WHIRL.ticks; k++) {
        caves.plan.next = Infinity;
        // Off, then round the edge as he comes to it.
        const out = outward(arena, man.state) > 0.75;
        const { x, z } = chief.state;
        const off = Math.atan2(x - man.state.x, z - man.state.z);
        man.state.yaw = out ? off + 1.2 : off;
        act(room, man, k > 20 ? KEY.FORWARD : 0);
      }
      expect(man.state.hp, `bearing ${a}`).toBe(8);
    }
  });
});

describe('its supplies', () => {
  it('lie round its edge, in view of its centre, off the ship and the run to its ramp', () => {
    // The ship is not down yet.
    const w = build({ ...CAVES, brushes: CAVES.brushes.filter(b => !b.lands) });
    const { ship } = CAVES_PLACES;
    const lip = onShip(ship, [0, 0, 7.1]);
    expect(supplies.filter(s => s.kind === 'ammo').length).toBeGreaterThan(2);
    expect(supplies.filter(s => s.kind === 'health').length).toBeGreaterThan(1);
    for (const { at } of supplies) {
      const [x, y, z] = at;
      const d = outward(arena, { x, z });
      expect(d > 0.5 && d < 0.9, `${at}`).toBe(true);
      expect(hidden(w, [CX, 36.6, CZ], [x, y + 0.4, z]), `${at}`).toBe(false);
      expect(Math.hypot(x - ship.at[0], z - ship.at[2]), `${at}`).toBeGreaterThan(8);
      const along = z - (53.8 + ((x - 68) / (lip[0] - 68)) * (lip[2] - 53.8));
      expect(x > lip[0] || Math.abs(along) > 2.5, `${at}`).toBe(true);
    }
  });

  it.each(ROLES)('give class %i ammunition and health again and again', role => {
    const { room, man } = there(role, CX - 14, CZ);
    guards(room).forEach(g => room.harm(g, Infinity));
    const { caves } = room.world;
    for (const kind of ['ammo', 'health'] as const) {
      const i = supplies.findIndex(s => s.kind === kind);
      const [x, , z] = supplies[i].at;
      const gun = role === ROLE.MARINE ? 'rifle' : 'side';
      for (let n = 0; n < 2; n++) {
        put(man, x, z);
        Object.assign(man.state, { hp: 2, [gun]: 0 });
        act(room, man);
        expect(kind === 'ammo' ? man.state[gun] : man.state.hp).toBeGreaterThan(
          kind === 'ammo' ? 0 : 2,
        );
        expect(caves!.gone[i]).toBe(BACK_IN[kind]);
        // Off it, till it is back: not before its time.
        Object.assign(man.state, { hp: 2, [gun]: 0 });
        for (let k = 0; k < BACK_IN[kind]; k++) {
          put(man, CX, CZ);
          act(room, man);
        }
        expect(caves!.gone[i]).toBe(0);
      }
    }
  });

  it('are all there again after a death', () => {
    const { room, man } = there(ROLE.MARINE, CX - 14, CZ);
    room.world.caves!.gone.fill(500);
    room.harm(man, Infinity);
    for (let k = 0; k < 600 && man.state.down; k++) {
      act(room, man);
    }
    expect(room.world.caves!.gone.every(n => n === 0)).toBe(true);
  });
});
