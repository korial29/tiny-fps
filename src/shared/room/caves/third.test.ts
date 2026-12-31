// The third weapon of the caves (docs/CAVES.md "The chief"; the user, 2026-12-31): there once the guards' chief is alone, who leaves
// him the time to take it; found once, kept after a death; and nothing of it outlasts the caves.
import { describe, expect, it } from 'vitest';
import { act, die } from '../../../../test/caves';
import { chiefOf, men } from '../../../../test/caves-chief';
import { peer } from '../../../../test/room';
import { outward } from '../../caves/arena';
import { CHIEF, FOUND, LULL } from '../../caves/data';
import { playerKit } from '../../caves/kit';
import { CAVES } from '../../caves/level';
import { CAVES_PLACES } from '../../caves/places';
import { onShip } from '../../caves/ship';
import { PART } from '../../caves/types';
import { ROLE } from '../../kit';
import { ROOFTOPS } from '../../map';
import { spawn } from '../../physics/state';
import { refill } from '../../rank';
import { Room } from '../../room';
import type { PlayerState } from '../../types';
import { build, hidden } from '../../world';
import { readyCaves } from './ready';

readyCaves();
const ROLES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const arena = CAVES_PLACES.ambushes.at(-1)!.arena!;
const [CX, , CZ] = arena.at;
const third = CAVES_PLACES.finds.find(f => f.kind === 'third')!;

/** What each class has once it is found. */
const HAS: Record<number, (p: PlayerState) => boolean> = {
  [ROLE.MARINE]: p => !!p.blade,
  [ROLE.NINJA]: p => p.ammo > 0,
  [ROLE.HUNTER]: p => (p.rifle ?? -1) >= 0,
};

const plain = (role: number) => {
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.ASCENT },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role }));
  const [man] = room.humans();
  const caves = room.ctf.caves!;
  const there = (x = CX - 12, z = CZ + 6) => {
    Object.assign(man.state, { x, y: 35, z, vx: 0, vy: 0, vz: 0, hp: 8 });
    act(room, man);
  };
  const enter = () => {
    Object.assign(caves, { awake: true, played: 0xff });
    there();
    there();
  };
  enter();
  const alone = () => {
    men(room).forEach(g => room.harm(g, Infinity));
    there();
    there();
  };
  return { room, man, caves, state: caves.state, there, enter, alone };
};

describe('the third weapon', () => {
  it('lies at the edge of the plain, in view of its middle, off the ship and the run to its ramp', () => {
    const w = build({ ...CAVES, brushes: CAVES.brushes.filter(b => !b.lands) });
    const [x, y, z] = third.at;
    const d = outward(arena, { x, z });
    expect(d > 0.5 && d < 0.9).toBe(true);
    expect(hidden(w, [CX, 36.6, CZ], [x, y + 1, z])).toBe(false);
    const lip = onShip(CAVES_PLACES.ship, [0, 0, 7.1]);
    expect(Math.abs(z - (53.8 + ((x - 68) / (lip[0] - 68)) * (lip[2] - 53.8)))).toBeGreaterThan(
      2.5,
    );
  });

  it.each(ROLES)('is there for class %i once the last man is down, and not before', role => {
    const { man, state, there, alone } = plain(role);
    there(third.at[0], third.at[2]);
    expect(state.offered).toBe(false);
    expect(state.found & FOUND.third).toBe(0);
    expect(HAS[role](man.state)).toBe(false);
    alone();
    expect(state.offered).toBe(true);
    there(third.at[0], third.at[2]);
    expect(state.found & FOUND.third).toBe(FOUND.third);
    expect(HAS[role](man.state)).toBe(true);
  });

  it.each(ROLES)('is class %i’s again after a death, his men up or not', role => {
    const { room, man, state, there, enter, alone } = plain(role);
    alone();
    there(third.at[0], third.at[2]);
    die(room, man);
    expect(HAS[role](man.state)).toBe(true);
    enter();
    expect(men(room).length).toBe(5);
    expect(state.found & FOUND.third).toBe(FOUND.third);
  });

  it('is to be earned again when he dies without it', () => {
    const { room, man, state, there, enter, alone } = plain(ROLE.MARINE);
    alone();
    die(room, man);
    enter();
    expect(state.offered).toBe(false);
    there(third.at[0], third.at[2]);
    expect(man.state.blade).toBeFalsy();
  });

  it('has the bow’s arrows filled by a pack, once he has it', () => {
    const { room, man, there, alone } = plain(ROLE.NINJA);
    const { at } = CAVES_PLACES.supplies!.find(s => s.kind === 'ammo')!;
    alone();
    there(third.at[0], third.at[2]);
    const full = man.state.ammo;
    man.state.ammo = 0;
    there(at[0], at[2]);
    expect(man.state.ammo).toBe(full);
    expect(refill(man.state, room.kit(man))).toBe(false);
  });

  it('leaves no trace on what he has elsewhere, which his rank gives', () => {
    for (const role of ROLES) {
      const p = spawn(1, build(ROOFTOPS), 0, 0, playerKit(role, ROOFTOPS, 2));
      expect(HAS[role](p)).toBe(false);
    }
  });
});

describe('the chief, his last man down', () => {
  it('waits at the centre till it is found, then comes', () => {
    const { room, man, caves, there, alone } = plain(ROLE.MARINE);
    alone();
    for (let k = 0; k < LULL.ticks - 60; k++) {
      there();
      expect(caves.duel).toBeUndefined();
    }
    const { x, z } = chiefOf(room).state;
    expect(Math.hypot(x - CX, z - CZ)).toBeLessThan(1.5);
    there(third.at[0], third.at[2]);
    there();
    expect(caves.duel).toBeDefined();
    expect(man.state.down).toBeFalsy();
  });

  it('comes without it being found too, after a while or as he is hurt; it lies there still', () => {
    const slow = plain(ROLE.HUNTER);
    slow.alone();
    for (let k = 0; k <= LULL.ticks; k++) {
      slow.there();
    }
    expect(slow.caves.duel).toBeDefined();
    slow.there(third.at[0], third.at[2]);
    expect(slow.state.found & FOUND.third).toBe(FOUND.third);

    const quick = plain(ROLE.HUNTER);
    quick.alone();
    const chief = chiefOf(quick.room);
    chief.state.hp -= LULL.hurt - 1;
    quick.there();
    expect(quick.caves.duel).toBeUndefined();
    chief.state.hp--;
    quick.there();
    expect(quick.caves.duel).toBeDefined();
    expect(quick.caves.duel!.of).toBe(CHIEF.hp.hunter);
  });
});
