// The Dictator's fight through the room (boss/, room/boss.ts): its limits and roster, the throne and
// its three waves of guards, the saber, the bunker, his own health, the win and the clock, the
// guards' classes drawn from the seed alone, and the fight on the wire. HIGHLINE, his lair's map,
// passed explicitly.
import { describe, expect, it } from 'vitest';
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { HIGHLINE } from '../map';
import { mapOf } from '../maps';
import { canStand, floorAt } from '../physics/collision';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { ROLE } from '../kit';
import { KEY } from '../types';
import type { Rules } from '../types';
import { build } from '../world';
import { join, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { BUNKER_HP, lairOf } from '.';
import {
  ATTACKERS,
  BOSS_DOWNS,
  BOSS_HP,
  BOSS_TIME,
  DICTATOR,
  GUARD_ROLES,
  LAIRS,
  PHASE,
  WAVES,
} from './data';
import { aloof, bossKeys } from '../room/boss';

const setup = (rules: Partial<Rules> = {}) => {
  const room = new Room({ mode: 'boss', map: 'highline', ...rules }, HIGHLINE);
  const c = join(room, 'h');
  room.tick();
  const throne = room.ctf.boss!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  const boss = () => byId(throne.boss);
  const guards = () => throne.guards.map(byId).filter(Boolean);
  /** Puts down every guard of this wave, then lets the room see it. */
  const beat = () => {
    guards().forEach(g => room.harm(g, 100));
    room.tick();
  };
  const end = (p: Peer) => p.texts.find(m => m.t === 'end');
  return { room, c, throne, byId, boss, guards, beat, end };
};

/** Where `p` stands, to the centimetre. */
const at = (p: Player) => [p.state.x, p.state.y, p.state.z].map(v => Math.round(v * 100) / 100);

describe('the Dictator: the room', () => {
  it('plays to his health in 10 minutes, the people red, he a blue bot named in the roster', () => {
    const { room, c, boss } = setup();
    expect(room.rules).toMatchObject({ scoreLimit: BOSS_DOWNS, timeLimit: BOSS_TIME });
    const r = roster(c);
    expect(r.mode).toBe('boss');
    expect(r.boss).toBe(boss().info.id);
    expect(boss().bot).toBeDefined();
    expect(boss().info.team).toBe(DICTATOR);
    expect(r.players.find(p => p.id === r.you)?.team).toBe(ATTACKERS);
  });

  it('brings red bots beside the people, half of Rules.bots, and no more', () => {
    const { room } = setup({ bots: 6 });
    const reds = room.players().filter(p => p.info.team === ATTACKERS);
    expect(reds.filter(p => p.bot)).toHaveLength(2);
  });

  it('gives red bots the class of Rules.botRoles’ mates (the conquest’s palace: never a xeno)', () => {
    for (const mates of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      const { room, guards } = setup({ bots: 8, botRoles: { mates } });
      const reds = room.players().filter(p => p.info.team === ATTACKERS && p.bot);
      expect(reds).toHaveLength(3);
      expect(reds.every(p => p.info.role === mates)).toBe(true);
      expect(guards().every(g => (GUARD_ROLES as readonly number[]).includes(g.info.role!))).toBe(
        true,
      );
    }
  });
});

describe('the Dictator: phase 1, the throne', () => {
  it('sits him on his throne, unarmed, out of reach and nobody’s target, his keys all dropped', () => {
    const { room, throne, boss } = setup();
    expect(throne.phase).toBe(PHASE.THRONE);
    expect(at(boss())).toEqual(LAIRS.highline.throne.slice(0, 3));
    expect(boss().state).toMatchObject({ ammo: -1, blade: false, rockets: -1 });
    room.harm(boss(), 100);
    expect(throne.hp).toBe(BOSS_HP);
    expect(boss().state.down).toBe(0);
    expect(aloof(room, boss().info.id)).toBe(true);
    expect(bossKeys(room, boss(), KEY.FORWARD | KEY.FIRE)).toBe(0);
  });

  it('sends 3, then 4, then 5 guards, each wave once the last is all down; they never come back', () => {
    const { room, throne, guards, beat, c } = setup();
    for (const [k, size] of WAVES.entries()) {
      expect(throne.wave).toBe(k + 1);
      expect(guards()).toHaveLength(size);
      expect(guards().every(g => g.info.team === DICTATOR && g.bot)).toBe(true);
      expect(guards().every(g => (GUARD_ROLES as readonly number[]).includes(g.info.role!))).toBe(
        true,
      );
      ticks(room, SNAP_EVERY);
      expect(snap(c).boss).toEqual({ phase: PHASE.THRONE, wave: k + 1, left: size, hp: BOSS_HP });
      // One down lies there, the wave goes on.
      const [first, ...rest] = guards();
      room.harm(first, 100);
      ticks(room, 4 * TICK_HZ);
      expect(first.state.down).toBeGreaterThan(0);
      expect(throne.wave).toBe(k + 1);
      expect(throne.left).toBe(rest.length);
      beat();
    }
    expect(throne.phase).toBe(PHASE.SABER);
    expect(guards()).toHaveLength(0);
    expect(room.players().filter(p => p.info.team === DICTATOR)).toHaveLength(1);
  });

  it('draws the guards’ classes from the match’s seed alone', () => {
    const roles = (seed: number) => {
      const { guards, beat } = setup({ seed });
      const out: number[] = [];
      for (let k = 0; k < WAVES.length; k++) {
        out.push(...guards().map(g => g.info.role!));
        beat();
      }
      return out;
    };
    const a = roles(7);
    expect(roles(7)).toEqual(a);
    expect(a).toHaveLength(WAVES.reduce((n, w) => n + w, 0));
    // Over a few seeds, every class comes, and the draws differ.
    const many = [1, 2, 3, 4].map(roles);
    expect(new Set(many.flat())).toEqual(new Set(GUARD_ROLES));
    expect(new Set(many.map(r => r.join())).size).toBeGreaterThan(1);
  });
});

describe('the Dictator: phases 2 and 3', () => {
  const saber = (rules: Partial<Rules> = {}) => {
    const s = setup(rules);
    WAVES.forEach(() => s.beat());
    return s;
  };

  it('comes down to the arena with the katana alone, and takes the damage from his own pool', () => {
    const { room, throne, boss, c } = saber();
    expect(at(boss())).toEqual(LAIRS.highline.arena.slice(0, 3));
    ticks(room, 1);
    expect(boss().state).toMatchObject({ blade: true, wield: true, ammo: -1, rockets: -1 });
    const body = boss().state.hp;
    room.harm(boss(), 10);
    expect(throne.hp).toBe(BOSS_HP - 10);
    expect(boss().state.hp).toBe(body);
    expect(boss().state.down).toBe(0);
    expect(aloof(room, boss().info.id)).toBe(false);
    expect(bossKeys(room, boss(), KEY.FORWARD | KEY.FIRE)).toBe(KEY.FORWARD | KEY.FIRE);
    ticks(room, SNAP_EVERY);
    expect(snap(c).boss).toMatchObject({ phase: PHASE.SABER, hp: BOSS_HP - 10, left: 0 });
  });

  it('falls back to his bunker at 30 % of his health, firing rockets without end, rooted', () => {
    const { room, throne, boss } = saber();
    room.harm(boss(), BOSS_HP - BUNKER_HP - 1);
    expect(throne.phase).toBe(PHASE.SABER);
    room.harm(boss(), 1);
    expect(throne.phase).toBe(PHASE.BUNKER);
    room.tick();
    expect(at(boss())).toEqual(LAIRS.highline.bunker.slice(0, 3));
    expect(boss().state).toMatchObject({ blade: false, wield: false, rockets: 24 });
    expect(bossKeys(room, boss(), KEY.FORWARD | KEY.JUMP | KEY.FIRE)).toBe(KEY.FIRE);
    ticks(room, TICK_HZ);
    expect(boss().state.rocketed).toBe(true);
  });

  it('is put back in his place, unhurt, by a death that skips health', () => {
    const { room, throne, boss } = saber();
    boss().state.x += 5;
    room.harm(boss(), Infinity);
    expect(throne.hp).toBe(BOSS_HP);
    room.tick();
    expect(at(boss())).toEqual(LAIRS.highline.arena.slice(0, 3));
  });

  it('is beaten at 0: red wins at once, nothing gives his health back', () => {
    const { room, throne, boss, c, end } = saber();
    room.harm(boss(), BOSS_HP - 5);
    ticks(room, 5 * TICK_HZ);
    expect(throne.hp).toBe(5);
    room.harm(boss(), 50);
    expect(boss().state.down).toBeGreaterThan(0);
    ticks(room, SNAP_EVERY);
    expect(end(c)).toMatchObject({ t: 'end', score: [1, 0], win: ATTACKERS });
    expect(snap(c).boss?.hp).toBe(0);
  });

  it('wins for blue when the clock runs out, and the next match starts on the throne again', () => {
    const { room, throne, boss, c, end } = saber({ timeLimit: 2 });
    room.harm(boss(), 10);
    ticks(room, 3 * TICK_HZ);
    expect(end(c)).toMatchObject({ t: 'end', score: [0, 0], win: DICTATOR });
    while (room.ctf.over) {
      room.tick();
    }
    room.tick();
    expect(throne).toMatchObject({ phase: PHASE.THRONE, wave: 1, hp: BOSS_HP });
    expect(throne.guards).toHaveLength(WAVES[0]);
    expect(at(boss())).toEqual(LAIRS.highline.throne.slice(0, 3));
  });
});

describe('the Dictator: his lairs', () => {
  it('stands over a floor at each of his places, with room to stand', () => {
    for (const [key, lair] of Object.entries(LAIRS)) {
      const w = build(mapOf(key));
      for (const [x, y, z] of [lair.throne, lair.arena, lair.bunker]) {
        expect(floorAt(w, x, z, y + 0.5)).toBe(y);
        expect(canStand({ x, y, z } as never, w)).toBe(true);
      }
    }
  });

  it('takes a map’s team points where it has no lair of its own', () => {
    const lair = lairOf('nowhere', HIGHLINE);
    expect(lair.throne.slice(0, 3)).toEqual(HIGHLINE.teams[1].base);
    expect(lair.arena.slice(0, 3)).toEqual(HIGHLINE.teams[0].base);
    expect(lairOf('highline', HIGHLINE)).toBe(LAIRS.highline);
  });
});
