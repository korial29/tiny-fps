// The escape in the room (Rules.escape, docs/ESCAPE.md): what he starts with, finds and keeps, the steps,
// the deaths, the flight's alarm and reinforcements, and the way out.
import { describe, expect, it } from 'vitest';
import { ESCAPE, ESCAPE_FORT, escape } from '../../../test/escape';
import { put } from '../../../test/fort';
import { input, ticks } from '../../../test/room';
import { ESCAPE_RANK, FOUND, RESERVE, RESERVE_ALL, RESERVE_EVERY } from '../escape/data';
import { STEP } from '../escape/types';
import { ROLE, kitOf } from '../kit';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import type { Room } from '../room';
import type { Player } from './shared';

const CLASSES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const GUARDS = ESCAPE_FORT.rounds.length + ESCAPE_FORT.searchlights!.length;

/** The fields of the weapons he has, the ninja's and the Hunter's in the marine's (rank/index.ts ARMS). */
const arms = (p: PlayerState): string[] => {
  const held: [string, number | undefined | false][] = [
    ['ammo', p.ammo],
    ['side', p.side],
    ['rifle', p.rifle],
    ['nades', p.nades || -1],
    ['flak', p.flak],
    ['rail', p.rail],
    ['rockets', p.rockets],
    ['blade', p.blade && 1],
  ];
  return held.filter(([, n]) => (n || -1) > 0).map(([name]) => name);
};
let seq = 1;
/** One step of his, standing still or with `keys`. */
const act = (room: Room, man: Player, keys = 0): void => {
  seq = (seq + 1) & 0xffff;
  room.receive(man.conn!, input(seq, keys, man.state.yaw));
  room.tick();
};
/** He is put `z` along the way and takes a step there. */
const walk = (room: Room, man: Player, z: number): void => {
  put(man, [0, 1, z]);
  act(room, man);
};
/** He dies, and comes back. */
const die = (room: Room, man: Player): void => {
  room.harm(man, Infinity);
  expect(man.state.down).toBeGreaterThan(0);
  for (let k = 0; man.state.down && k < 1200; k++) {
    act(room, man);
  }
  expect(man.state.down).toBe(0);
};
const late = (room: Room) => room.players().filter(p => room.ctf.escape!.late(p.info.id));

describe('escape: what he has', () => {
  it.each(CLASSES)('class %i starts bare in his cell, at rank 1 whatever his profile', role => {
    const { room, man } = escape(role);
    act(room, man);
    expect(arms(man.state)).toEqual([]);
    expect(man.state.wield).toBeFalsy();
    expect(man.info.rank).toBe(ESCAPE_RANK);
    expect(man.state.hp).toBe(kitOf(role, room.world.def, ESCAPE_RANK).hp);
    expect([man.state.x, man.state.z]).toEqual([0, 40]);
    expect(room.world.escape).toMatchObject({ step: STEP.CELL, found: 0 });
  });

  it.each(CLASSES)('class %i strikes the grate down with his bare hands', role => {
    const { room, man } = escape(role);
    const grate = room.world.weak![0];
    put(man, [0, 1, 30.9]);
    for (let k = 0; k < 200 && !grate.open; k++) {
      act(room, man, k % 40 < 2 ? KEY.FIRE : 0);
    }
    expect(grate.open).toBe(true);
    expect(arms(man.state)).toEqual([]);
  });

  it.each(CLASSES)('class %i kills a guard from behind with his bare hands', role => {
    const { room, man, blue } = escape(role);
    act(room, man);
    const guard = blue.find(p => room.ctf.sneak!.guards.get(p.info.id)!.role === 'guard')!;
    const { x, z, yaw } = guard.state;
    // He looks along his yaw, away: the man is a metre behind him.
    put(man, [x + Math.sin(yaw), 1, z + Math.cos(yaw)], yaw);
    for (let k = 0; k < 200 && !guard.state.down; k++) {
      act(room, man, k % 20 < 2 ? KEY.USE : 0);
    }
    expect(guard.state.down).toBeGreaterThan(0);
    expect(man.state.down).toBe(0);
    expect(arms(man.state)).toEqual([]);
  });

  it.each([
    [ROLE.MARINE, ['ammo'], ['ammo', 'rifle', 'nades']],
    [ROLE.NINJA, ['blade'], ['side', 'blade']],
    [ROLE.HUNTER, ['side', 'blade'], ['ammo', 'side', 'blade']],
  ])('class %i finds its first weapon, then its second', (role, first, second) => {
    const { room, man } = escape(role);
    walk(room, man, 12);
    expect(arms(man.state)).toEqual(first);
    walk(room, man, -8);
    expect(arms(man.state)).toEqual(second);
    expect(room.world.escape!.found).toBe(FOUND.first | FOUND.second);
  });

  it.each(CLASSES)('class %i comes back at his step with them, full', role => {
    const { room, man } = escape(role);
    act(room, man);
    die(room, man);
    expect([arms(man.state), man.state.z]).toEqual([[], 40]);
    walk(room, man, 12);
    const full = { ...man.state };
    die(room, man);
    expect(arms(man.state)).toEqual(arms(full));
    expect([man.state.ammo, man.state.hp]).toEqual([
      full.ammo,
      kitOf(role, room.world.def, ESCAPE_RANK).hp,
    ]);
    expect([man.state.x, man.state.z]).toEqual([0, 17]);
    expect(room.ctf.over).toBe(false);
  });

  it('gives a find once: walking on it again fills nothing', () => {
    const { room, man } = escape();
    walk(room, man, 12);
    man.state.ammo = 3;
    walk(room, man, 12);
    expect(man.state.ammo).toBe(3);
  });
});

describe('escape: the steps', () => {
  it('go forward alone, one at a time or over one', () => {
    const { room, man } = escape();
    const at = (z: number) => {
      walk(room, man, z);
      return room.world.escape!.step;
    };
    expect([at(40), at(25), at(40)]).toEqual([STEP.CELL, STEP.SEWER, STEP.SEWER]);
    expect([at(12), at(5), at(15), at(25)]).toEqual([STEP.POST, STEP.YARD, STEP.YARD, STEP.YARD]);
    expect([at(-8), at(-13), at(5)]).toEqual([STEP.ARMOURY, STEP.FLIGHT, STEP.FLIGHT]);
  });

  it('do not pass a weapon he has not found', () => {
    const { room, man } = escape();
    walk(room, man, 5);
    expect(room.world.escape!.step).toBe(STEP.CELL);
    walk(room, man, 12);
    // In the armoury, past the rifle.
    put(man, [30, 1, -8]);
    act(room, man);
    walk(room, man, -30);
    expect(room.world.escape!.step).toBe(STEP.ARMOURY);
  });

  it('start where the rules say, with what is found by then', () => {
    const found = [0, 1, 2, 3, 4, 5].map(k => {
      const { room, man } = escape(ROLE.MARINE, { escapeStep: k });
      expect(room.world.escape!.step).toBe(k);
      expect([man.state.x, man.state.z]).toEqual([0, ESCAPE.steps[k].back[2]]);
      return arms(man.state);
    });
    const [none, first] = [[], ['ammo']];
    expect(found).toEqual([none, none, none, first, first, ['ammo', 'rifle', 'nades']]);
  });

  it('are at the start again in the next match', () => {
    const { room, man } = escape();
    walk(room, man, 12);
    room.ctf.reset();
    room['restart'](room.players());
    act(room, man);
    expect(room.world.escape).toMatchObject({ step: STEP.CELL, found: 0 });
    expect([arms(man.state), man.state.z]).toEqual([[], 40]);
  });
});

describe('escape: the guards', () => {
  it('has the rounds and the searchlights alone, no officer nor bodyguard', () => {
    const { room, blue } = escape();
    expect(blue).toHaveLength(GUARDS);
    expect(new Set(blue.map(p => p.info.name.replace(/ ?\d+$/, '')))).toEqual(new Set(['Guard']));
    ticks(room, 5);
    const roles = [...room.ctf.sneak!.guards.values()].map(g => g.role);
    expect(roles.filter(r => r === 'sentry')).toHaveLength(1);
    expect(roles.filter(r => r === 'guard')).toHaveLength(GUARDS - 1);
    expect(room.ctf.hit!.officer).toBe(-1);
  });

  it('leaves the dead dead and the broken grate broken when he comes back, and the alarm over', () => {
    const { room, man, blue } = escape();
    act(room, man);
    room.world.weak![0].open = true;
    room.harm(blue[2], Infinity, man);
    room.ctf.sneak!.alarm = true;
    die(room, man);
    expect(blue[2].state.down).toBeGreaterThan(0);
    expect(room.world.weak![0].open).toBe(true);
    expect(room.ctf.sneak!.alarm).toBe(false);
    expect([...room.ctf.sneak!.guards.values()].some(g => g.alert)).toBe(false);
    ticks(room, 200);
    expect(blue[2].state.down).toBeGreaterThan(0);
  });

  it('goes to the alarm at the second weapon, which can end', () => {
    const { room, man } = escape();
    walk(room, man, 12);
    expect(room.ctf.sneak!.alarm).toBe(false);
    walk(room, man, -8);
    act(room, man);
    expect(room.ctf.sneak!.alarm).toBe(true);
    put(man, [0, 1, 48]);
    ticks(room, 60 * 40);
    expect(room.ctf.sneak!.alarm).toBe(false);
  });
});

describe('escape: the flight', () => {
  const flight = () => {
    const out = escape(ROLE.MARINE, { escapeStep: STEP.FLIGHT });
    act(out.room, out.man);
    return out;
  };

  it('has an alarm that never ends, and starts again after a death', () => {
    const { room, man } = flight();
    man.state.hp = 1e6;
    ticks(room, 60 * 40);
    expect(room.ctf.sneak!.alarm).toBe(true);
    man.state.hp = 1;
    die(room, man);
    act(room, man);
    act(room, man);
    expect(room.ctf.sneak!.alarm).toBe(true);
  });

  it('brings in three at a time at most and eight in all, by the gates', () => {
    const { room, man } = flight();
    let most = 0;
    for (let k = 0; k < RESERVE_EVERY * 40; k++) {
      man.state.hp = 100;
      room.tick();
      const up = late(room).filter(p => !p.state.down);
      most = Math.max(most, up.length);
      if (k % 200 === 0) {
        up.slice(0, 1).forEach(p => room.harm(p, Infinity, man));
      }
    }
    expect(most).toBeLessThanOrEqual(RESERVE);
    expect(room.ctf.escape!.sent).toBe(RESERVE_ALL);
    expect(room.players().length).toBeLessThanOrEqual(16);
    expect(late(room).every(p => p.state.down)).toBe(true);
  });

  it('stops at three while they live', () => {
    const { room, man } = flight();
    for (let k = 0; k < RESERVE_EVERY * 6; k++) {
      man.state.hp = 100;
      late(room).forEach(p => (p.state.hp = 100));
      room.tick();
    }
    expect(late(room)).toHaveLength(RESERVE);
    expect(room.ctf.escape!.sent).toBe(RESERVE);
  });

  it('is won at the exit, and there alone in the flight', () => {
    const early = escape();
    walk(early.room, early.man, -47);
    ticks(early.room, 10);
    expect(early.room.ctf.over).toBe(false);
    const { room, man } = flight();
    ticks(room, 10);
    expect(room.ctf.over).toBe(false);
    walk(room, man, -47);
    room.tick();
    expect(room.ctf.over).toBe(true);
    expect(room.ctf.score[0]).toBeGreaterThan(room.ctf.score[1]);
  });

  it('has no clock', () => {
    const { room } = escape();
    const clock = room.ctf['clock'];
    ticks(room, 120);
    expect(room.ctf['clock']).toBe(clock);
  });
});

describe('escape: until he plays', () => {
  it('holds the garrison and the flight’s alarm while he only stands behind his menu', () => {
    const { room, man, blue } = escape(ROLE.MARINE, { escapeStep: STEP.FLIGHT }, false);
    const at = () => blue.map(p => [p.state.x, p.state.z, p.state.yaw]);
    const before = at();
    const hp = man.state.hp;
    for (let k = 0; k < 600; k++) {
      // A page behind its menu sends the weapon he chose, and no move.
      act(room, man, KEY.RIFLE);
    }
    expect(at()).toEqual(before);
    expect(man.state.hp).toBe(hp);
    expect(room.ctf.sneak!.alarm).toBeFalsy();
    expect(room.ctf.escape!.sent).toBe(0);
    act(room, man, KEY.FORWARD);
    act(room, man);
    expect(room.ctf.escape!.awake).toBe(true);
    ticks(room, 5);
    expect(room.ctf.sneak!.alarm).toBeTruthy();
  });
});
