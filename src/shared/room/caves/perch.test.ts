// Nobody is out of the guards' reach on a fallen trunk of their plain, the real one (docs/CAVES.md "The chief"; the user, 2026-12-31:
// "you can climb on a rock of the scenery and kill everyone without doing anything").
import { describe, expect, it } from 'vitest';
import { act } from '../../../../test/caves';
import { chiefOf, guards, men } from '../../../../test/caves-chief';
import { peer } from '../../../../test/room';
import { outward } from '../../caves/arena';
import { SPECIAL } from '../../caves/chief/data';
import { choices } from '../../caves/chief/state';
import { FOUND, PERCH } from '../../caves/data';
import { CAVES } from '../../caves/level';
import { TRUNKS } from '../../caves/outside.data';
import { CAVES_PLACES } from '../../caves/places';
import { PART } from '../../caves/types';
import { SHOCK_KNOCK } from '../../constants/blade';
import { TICK_HZ } from '../../constants/core';
import { ROLE } from '../../kit';
import { floorAt } from '../../physics/collision';
import { Room } from '../../room';
import type { Player } from '../shared';
import { aloft, thrown } from './perch';
import { readyCaves } from './ready';

readyCaves();
const arena = CAVES_PLACES.ambushes.at(-1)!.arena!;
const PLAIN = arena.at[1];
const ROLES = Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER });
/** Places along the top of each trunk in the plain. */
const TOPS = TRUNKS.flatMap((t, i) =>
  [-0.42, 0, 0.42]
    .map(s => ({
      trunk: i,
      x: t.at[0] + s * t.len * Math.cos(t.way),
      z: t.at[1] + s * t.len * Math.sin(t.way),
    }))
    .filter(p => outward(arena, p) < 1),
);

/** Up at (x, z), the men there or the chief alone, who waits for nothing (LULL). */
const up = (role: number, { x, z }: { x: number; z: number }, alone: boolean) => {
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.ASCENT },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role }));
  const [man] = room.humans();
  Object.assign(room.ctf.caves!, { awake: true, played: 0xff });
  room.world.caves!.found |= FOUND.third;
  const still = { vx: 0, vy: 0, vz: 0, hp: 8 };
  Object.assign(man.state, { x: arena.at[0] - 12, y: PLAIN, z: arena.at[2], ...still });
  act(room, man);
  act(room, man);
  if (alone) {
    men(room).forEach(g => room.harm(g, Infinity));
  }
  const top = floorAt(room.world, x, z, PLAIN + 3);
  Object.assign(man.state, { x, y: top, z, ...still });
  return { room, man, top };
};

/** He stands still for `ticks` at most, till a blow lands: who swings then, and the specials seen. */
const stands = (room: Room, man: Player, ticks: number) => {
  const acts = new Set<number>();
  for (let k = 1; k <= ticks; k++) {
    act(room, man);
    acts.add(room.ctf.caves!.duel?.act ?? 0);
    if (man.state.hp < 8) {
      return { at: k, by: room.players().find(p => p.info.id === man.by)!, acts };
    }
  }
  return { at: Infinity, by: undefined, acts };
};

describe('a man up on a trunk of the plain', () => {
  it('has two trunks to stand on, over the chief’s ring', () => {
    expect(new Set(TOPS.map(t => t.trunk)).size).toBe(2);
    const { room } = up(ROLE.MARINE, TOPS[0], false);
    for (const { x, z } of TOPS) {
      const top = floorAt(room.world, x, z, PLAIN + 3);
      expect(top).toBeGreaterThan(PLAIN + PERCH.step);
    }
  });

  for (const [name, role] of ROLES) {
    for (const [who, alone] of [
      ['his men', false],
      ['the chief alone', true],
    ] as const) {
      it(`is struck by ${who} within 10 s and thrown down: ${name}`, () => {
        // All along each trunk for the first of them, whose guards are the others' too; its middle for those.
        const places = role === ROLE.MARINE ? TOPS : TOPS.filter((_, i) => i % 3 === 1);
        for (const place of places) {
          const { room, man, top } = up(role, place, alone);
          const { at, by, acts } = stands(room, man, 10 * TICK_HZ);
          expect(at).toBeLessThan(Infinity);
          expect(man.state.y).toBeCloseTo(top, 1);
          expect(by!.info.chief ?? false).toBe(alone);
          // A halberd is seen to go up at him.
          if (by!.state.swing && by!.state.y < PLAIN + 0.1) {
            expect(by!.state.pitch).toBeGreaterThan(0.2);
          }
          // The ring and the crescent would go by under him.
          expect([...acts].filter(a => a === SPECIAL.SLAM || a === SPECIAL.CRESCENT)).toEqual([]);
          for (let k = 0; k < TICK_HZ && man.state.y > top - PERCH.step; k++) {
            act(room, man);
          }
          expect(man.state.y).toBeLessThanOrEqual(top - PERCH.step);
        }
      });
    }
  }
});

describe('the blow that throws him down', () => {
  it('is as any at one who stands on the plain, and of who is none of the caves’ guards', () => {
    const { room, man } = up(ROLE.MARINE, TOPS[1], false);
    const [guard] = guards(room);
    const way = [1, 0] as const;
    expect(thrown(room, guard, man, way, SHOCK_KNOCK)[2]).toBe(PERCH.push);
    expect(thrown(room, man, man, way, SHOCK_KNOCK)).toEqual([1, 0, SHOCK_KNOCK]);
    room.ctf.caves!.owner.delete(guard.info.id);
    expect(thrown(room, guard, man, way, SHOCK_KNOCK)).toEqual([1, 0, SHOCK_KNOCK]);
    const [, other] = guards(room);
    Object.assign(man.state, { x: arena.at[0], y: PLAIN + 1, z: arena.at[2] });
    expect(aloft(room.world, other.state, man.state)).toBe(false);
    expect(thrown(room, other, man, way, SHOCK_KNOCK)).toEqual([1, 0, SHOCK_KNOCK]);
  });

  it('leaves the chief his whirl alone at one up there, and not twice running', () => {
    expect(choices(SPECIAL.NONE, 8, true)).toEqual([SPECIAL.WHIRL]);
    expect(choices(SPECIAL.WHIRL, 8, true)).toEqual([]);
    expect(choices(SPECIAL.WHIRL, 8)).toEqual([SPECIAL.SLAM, SPECIAL.CRESCENT]);
  });
});

it('nothing is won from a ledge outside the plain, however high', () => {
  const { room, man } = up(ROLE.MARINE, TOPS[1], true);
  const chief = chiefOf(room);
  const { hp } = chief.state;
  Object.assign(man.state, { x: arena.at[0], y: PLAIN + 8, z: arena.at[2] - arena.r[1] - 1 });
  room.harm(chief, 1, man);
  expect(chief.state.hp).toBe(hp);
});
