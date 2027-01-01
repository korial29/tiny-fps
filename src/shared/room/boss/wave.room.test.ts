// What comes before a capital's boss fights (boss/wave.ts; the user, 2027-01-01): the guards he sends, by kind, he out of
// reach meanwhile, his opening act once they are beaten, the clock held; and the Jarl's cinematic, its length and its skip.
import { describe, expect, it } from 'vitest';
import { input, join, snap, ticks } from '../../../../test/room';
import { relieve } from '../../../../test/relieve';
import { lairOf } from '../../boss';
import { ACT, ATTACKERS, BARS, DICTATOR, GUARD_HP, PHASE } from '../../boss/data';
import { BOSSES } from '../../boss/kinds';
import type { BossKind } from '../../boss/kinds';
import { GO, GUARDS, GUARD_BITE, GUARD_TOUGH, HELD_MOST, INTRO, ORDER } from '../../boss/wave';
import { SKIP_AFTER } from '../../caves/data';
import { SNAP_EVERY } from '../../constants/core';
import { ROLE } from '../../kit';
import { mapOf } from '../../maps';
import { canStand } from '../../physics/collision';
import { Room } from '../../room';
import { KEY } from '../../types';
import { hidden } from '../../world';
import { aloof } from '../boss';
import type { Player } from '../shared';

const KINDS: [BossKind, role: number, opening: number][] = [
  ['jarl', ROLE.HUNTER, ACT.ROAR],
  ['dreadnought', ROLE.MARINE, ACT.WAKE],
  ['kazehime', ROLE.NINJA, ACT.SUMMON],
];

const setup = (kind: BossKind, bots = 0, people = 1) => {
  const room = new Room(
    { mode: 'boss', boss: kind, bots },
    mapOf(BOSSES[kind].map, 'boss', undefined, kind),
  );
  const conns = Array.from({ length: people }, (_, k) => join(room, `h${k}`));
  room.tick();
  const throne = room.ctf.boss!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  const guards = () => throne.guards.map(byId);
  const at = (ps: readonly Player[] = room.players()) =>
    ps.map(({ state: { x, y, z, yaw, hp, shots } }) => [x, y, z, yaw, hp, shots]);
  let seq = 0;
  /** `n` ticks, each page sending `keys`. */
  const live = (n: number, keys = 0) => {
    for (let k = 0; k < n; k++) {
      conns.forEach(c => room.receive(c, input(seq, keys)));
      seq++;
      room.tick();
    }
  };
  return { room, conns, throne, byId, boss: byId(throne.boss), guards, at, live };
};

describe.each(KINDS)('the guards of the %s', (kind, role, opening) => {
  it('are men of his class, beside him, tougher than the Dictator’s and a clear way to red', () => {
    const { room, guards, boss } = setup(kind);
    expect(guards()).toHaveLength(GUARDS[0]);
    const { bounds } = lairOf(room.mapName, room.world.def, kind);
    for (const g of guards()) {
      const { x, y, z } = g.state;
      expect([g.info.team, g.info.role, g.info.kind]).toEqual([DICTATOR, role, undefined]);
      expect([g.state.hp, room.kit(g).hp]).toEqual([28, 28]);
      // What the wire holds of a health.
      expect(Math.max(...Object.values(GUARD_HP)) * GUARD_TOUGH).toBeLessThanOrEqual(31);
      expect(canStand(g.state, room.world)).toBe(true);
      expect(Math.hypot(x - boss.state.x, z - boss.state.z)).toBeLessThan(7);
      expect(x > bounds![0] && x < bounds![2] && z > bounds![1] && z < bounds![3]).toBe(true);
      const [rx, ry, rz] = room.world.def.teams[ATTACKERS].spawns[0];
      for (const side of [-0.4, 0, 0.4]) {
        expect(hidden(room.world, [x + side, y + 0.9, z + side], [rx, ry + 0.9, rz])).toBe(false);
      }
    }
  });

  it('wait for his order, then run at red; he stays at his place, out of reach, no target', () => {
    const { room, throne, boss, guards, at, live } = setup(kind, 11);
    live(1);
    if (kind === 'jarl') {
      throne.t = 1;
      live(1);
    } else {
      expect(throne.act).toBe(ACT.ORDER);
      const was = at(guards());
      live(GO - 2);
      expect(at(guards())).toEqual(was);
      live(ORDER - GO + 2);
    }
    expect(throne.act).toBe(ACT.WATCH);
    const [x, z] = [boss.state.x, boss.state.z];
    const far = () => {
      const [red] = room.players().filter(p => p.info.team === ATTACKERS);
      return Math.min(
        ...guards().map(g => Math.hypot(g.state.x - red.state.x, g.state.z - red.state.z)),
      );
    };
    const before = far();
    live(60);
    expect(far()).toBeLessThan(before - 2);
    const red = room.players().find(p => p.info.team === ATTACKERS)!;
    for (let k = 0; k < 120; k++) {
      room.harm(boss, 50, red);
      live(1);
      if (throne.act !== ACT.WATCH) {
        break;
      }
      expect(throne.hp).toBe(BARS[throne.phase]);
      expect([throne.foe, throne.strikes, aloof(room, throne.boss)]).toEqual([-1, [], true]);
      expect(Math.hypot(boss.state.x - x, boss.state.z - z)).toBeLessThan(0.3);
    }
  });

  it('hit for less than his class does', () => {
    const { room, throne, guards } = setup(kind);
    throne.go(ACT.WATCH);
    const red = room.players().find(p => p.info.team === ATTACKERS)!;
    const whole = red.state.hp;
    room.harm(red, 20, guards()[0]);
    expect(red.state.hp).toBe(whole - 20 * GUARD_BITE);
  });

  it('beaten, leave the room, and he opens his fight; the clock ran for none of it', () => {
    const { room, throne, guards, live } = setup(kind);
    live(1);
    const { clock } = room.ctf.wire();
    live(200);
    const red = room.players().find(p => p.info.team === ATTACKERS)!;
    red.state.hp = 1;
    relieve(room);
    // He meets the boss whole.
    expect(red.state.hp).toBe(room.kit(red).hp);
    expect(throne.act).toBe(opening);
    expect(room.ctf.wire().clock).toBe(clock);
    expect(throne.untouchable()).toBe(true);
    expect(room.players().some(p => p.info.name.startsWith('Guard'))).toBe(false);
    // Kazehime's own: her priests and their shrines, raised as ever.
    expect(guards()).toHaveLength(kind === 'kazehime' ? 6 : 0);
    live(180);
    expect(room.ctf.wire().clock).toBe(clock - 3);
    expect([throne.act, throne.waving()]).not.toContain(ACT.WATCH);
  });

  it('come again in a new match', () => {
    const { room, throne, guards, live } = setup(kind);
    live(1);
    relieve(room);
    throne.reset();
    live(2);
    expect(throne.waving()).toBe(true);
    expect(guards()).toHaveLength(GUARDS[0]);
    expect(room.players().filter(p => p.info.team === DICTATOR)).toHaveLength(GUARDS[0] + 1);
  });

  it('tells it all on the wire', () => {
    const { conns, throne, live } = setup(kind);
    for (const act of kind === 'jarl' ? [ACT.INTRO, ACT.WATCH] : [ACT.ORDER, ACT.WATCH]) {
      throne.go(act, act === ACT.WATCH ? 0 : 60);
      live(2 * SNAP_EVERY);
      const { boss } = snap(conns[0]);
      expect([boss!.act, boss!.left, boss!.wave]).toEqual([act, GUARDS[0], 1]);
      expect(Math.abs(boss!.t - throne.t)).toBeLessThan(4 + SNAP_EVERY);
    }
  });
});

it('runs the clock again past HELD_MOST, were a guard never found', () => {
  const { room, throne, live } = setup('dreadnought');
  live(1);
  const { clock } = room.ctf.wire();
  throne.go(ACT.WATCH);
  throne.now = HELD_MOST;
  live(120);
  expect(room.ctf.wire().clock).toBe(clock - 2);
});

describe('the Jarl’s cinematic', () => {
  const { FORWARD, FIRE, JUMP } = KEY;

  it('runs 9 s from the first input: nobody moves, shoots nor is hurt, the clock stands', () => {
    const { room, throne, at, live } = setup('jarl', 11, 2);
    const was = at();
    const { clock } = room.ctf.wire();
    ticks(room, 120);
    expect(throne.t).toBe(INTRO);
    // Held all along, a key is no press.
    live(INTRO - 1, FORWARD | FIRE);
    expect([throne.act, throne.t]).toEqual([ACT.INTRO, 1]);
    expect(at()).toEqual(was);
    expect(room.ctf.wire().clock).toBe(clock);
    live(1, FORWARD);
    expect(throne.act).toBe(ACT.WATCH);
    live(10, FORWARD);
    expect(at()).not.toEqual(was);
    // His guards had their order in it: they set off at once.
    expect(throne.phase).toBe(PHASE.HUNT);
  });

  it('ends on a fresh key of anyone past the guard time, and plays once a match', () => {
    const { room, throne, live, guards, at } = setup('jarl', 0, 2);
    live(SKIP_AFTER - 3, FORWARD);
    live(1, FORWARD | JUMP);
    expect(throne.act).toBe(ACT.INTRO);
    live(20, FORWARD);
    expect(throne.act).toBe(ACT.INTRO);
    const was = at(guards());
    live(1, FORWARD | JUMP);
    expect(throne.act).toBe(ACT.WATCH);
    live(5);
    expect(at(guards())).not.toEqual(was);
    relieve(room);
    live(300);
    expect([ACT.INTRO, ACT.ORDER, ACT.WATCH]).not.toContain(throne.act);
  });
});
