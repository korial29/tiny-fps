import { describe, expect, it } from 'vitest';
import { END_SCREEN, TICK_HZ } from '../constants/core';
import type { Every } from '../types';
import { join } from '../../../test/bot';
import { personaOf } from '../bot/persona';
import type { Persona } from '../bot/types';
import { WIN_HOLD } from './data';
import { createMatch } from './match';
import type { TacticsOptions } from './match';
import type { TacticsResult } from './result';

/** A timer the test drives: the room's ticks run only when the test calls room.tick(). */
const manual = () => {
  const timer = { on: false };
  const every: Every = () => {
    timer.on = true;
    return () => (timer.on = false);
  };
  return { timer, every };
};

const setUp = (o: TacticsOptions = {}) => {
  const { timer, every } = manual();
  const m = createMatch({ seed: 3, ...o }, every);
  join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  m.go();
  return { m, timer };
};

/** `team` holds every point WIN_HOLD seconds bar a tick: the next tick wins it the match. */
const win = (m: ReturnType<typeof setUp>['m'], team: number) => {
  for (const p of m.tactics.points()) {
    p.owner = team;
    p.bar = team === 0 ? 1 : -1;
  }
  m.tactics.held()[team] = WIN_HOLD - 0.5 / TICK_HZ;
};

describe('a mounted match', () => {
  it('tells its end once, won for the player’s side, and not the next match’s', () => {
    const { m } = setUp({ side: 1 });
    const ends: TacticsResult[] = [];
    m.on('end', r => ends.push(r));
    expect(m.tactics.team()).toBe(1);
    win(m, 1);
    for (let k = 0; k < 3 && !ends.length; k++) {
      m.room.tick();
    }
    expect(ends).toHaveLength(1);
    expect(ends[0]).toMatchObject({ won: true, winner: 1, reason: 'points', heroDowns: 0 });
    expect(ends[0].squadsLost).toBe(0);
    // Through the end screen into the next match, which the enemy wins: nothing more is told.
    for (let k = 0; k < (END_SCREEN + 1) * TICK_HZ && m.tactics.result(); k++) {
      m.room.tick();
    }
    expect(m.tactics.result()).toBeUndefined();
    m.room.tick();
    win(m, 0);
    for (let k = 0; k < 3 && !m.tactics.result(); k++) {
      m.room.tick();
    }
    expect(m.tactics.result()?.winner).toBe(0);
    expect(ends).toHaveLength(1);
  });

  it('plays the enemy at the level given, in aim and points, the player’s troops untouched', () => {
    const at = (foeSkill?: number) => {
      const { m } = setUp({ side: 0, ...(foeSkill === undefined ? {} : { foeSkill }) });
      // How fast each bot follows its aim: by the level alone (bot/persona.ts).
      const bots = (team: number) =>
        m.room
          .players()
          .filter(p => p.bot && p.info.team === team)
          .map(p => (p.bot as unknown as { persona: Persona }).persona.track);
      return { budget: m.tactics.shops().map(s => s.budget), bots };
    };
    expect(at().budget).toEqual([300, 300]);
    expect(at(0).budget).toEqual([300, 210]);
    expect(at(2).budget).toEqual([300, 255]);
    expect(at(7).budget).toEqual([300, 300]);
    const [easy, asBefore] = [at(0), at()];
    expect(new Set(easy.bots(1))).toEqual(new Set([personaOf(0, 0).track]));
    expect(easy.bots(0)).toEqual(asBefore.bots(0));
    expect(new Set(asBefore.bots(1))).toEqual(new Set([personaOf(0, 4).track]));
  });

  it('tells a defeat as lost for the player', () => {
    const { m } = setUp();
    const ends: TacticsResult[] = [];
    m.on('end', r => ends.push(r));
    win(m, 1);
    for (let k = 0; k < 3 && !ends.length; k++) {
      m.room.tick();
    }
    expect(ends).toMatchObject([{ won: false, winner: 1 }]);
  });

  /** Puts every fighter of `teams` down. */
  const wipe = (m: ReturnType<typeof setUp>['m'], ...teams: number[]) => {
    for (const p of m.room.players().filter(q => teams.includes(q.info.team))) {
      p.state.hp = 0;
      p.state.down = 120;
    }
  };

  it('ends at once on a side wiped out, whatever its bank, a draw when both are', () => {
    for (const [out, winner] of [
      [[0], 1],
      [[1], 0],
      [[0, 1], -1],
    ] as const) {
      const { m } = setUp({ side: 0 });
      const ends: TacticsResult[] = [];
      m.on('end', r => ends.push(r));
      m.room.tick();
      m.tactics.bank().fill(1000);
      wipe(m, ...out);
      for (let k = 0; k < 3; k++) {
        m.room.tick();
      }
      expect(ends).toMatchObject([{ won: winner === 0, winner, reason: 'wipe' }]);
    }
  });

  it('goes on while a drop bought before the last man fell is under way', () => {
    const { m } = setUp({ side: 0 });
    const sq = m.tactics.squads().find(s => s.team === 0)!;
    for (const p of m.room.players().filter(q => sq.ids.includes(q.info.id))) {
      p.state.hp = 0;
      p.state.down = 120;
    }
    m.room.tick();
    m.tactics.bank()[0] = 1000;
    expect(m.tactics.buy(sq)).toBe(true);
    wipe(m, 0);
    for (let k = 0; k < 5 * TICK_HZ; k++) {
      m.room.tick();
    }
    expect(m.tactics.sides()[0]).toBe(0);
    expect(m.tactics.result()).toBeUndefined();
  });

  it('puts the player on his side, spawned at its base', () => {
    const { m } = setUp({ side: 1 });
    const me = m.human()!;
    expect(me.info.team).toBe(1);
    const base = m.room.world.def.teams[1].base;
    const other = m.room.world.def.teams[0].base;
    const d = (b: readonly number[]) => Math.hypot(me.state.x - b[0], me.state.z - b[2]);
    expect(d(base)).toBeLessThan(d(other));
  });

  it('raises the enemy’s budget by 30 % in a defence', () => {
    const { m } = setUp({ defend: true, enemy: { budget: 300, force: [0] } });
    const foe = 1 - m.tactics.team();
    expect(m.tactics.shops()[foe].budget).toBe(390);
    expect(m.tactics.bank()[foe]).toBe(390 - 80);
  });

  it('ticks the room and sends snapshots before the deploy, the match held still', () => {
    const { timer, every } = manual();
    const m = createMatch({ seed: 3 }, every);
    const tab = join(m.room, 'hero');
    m.start();
    m.tactics.setup(m.human()!.info.id);
    const where = () => m.room.players().map(p => [p.state.x, p.state.y, p.state.z]);
    const before = { at: where(), clock: m.room.ctf.wire().clock, ticks: m.room.ticks };
    const sent = tab.bins.length;
    for (let k = 0; k < 2 * TICK_HZ; k++) {
      m.room.tick();
    }
    expect(timer.on).toBe(true);
    expect(m.room.ticks).toBe(before.ticks + 2 * TICK_HZ);
    expect(tab.bins.length).toBeGreaterThan(sent);
    expect(where()).toEqual(before.at);
    expect(m.room.ctf.wire().clock).toBe(before.clock);
    expect(m.tactics.seconds()).toBe(0);
    expect(m.tactics.held()).toEqual([0, 0]);
    expect(m.tactics.points().map(p => [p.owner, p.bar])).toEqual([
      [-1, 0],
      [-1, 0],
      [-1, 0],
    ]);
    m.go();
    for (let k = 0; k < 2 * TICK_HZ; k++) {
      m.room.tick();
    }
    expect(m.tactics.seconds()).toBe(2);
    expect(m.room.ctf.wire().clock).toBeLessThan(before.clock);
    expect(where()).not.toEqual(before.at);
  });

  it('leaves no tick running once destroyed', () => {
    const { m, timer } = setUp();
    m.room.tick();
    const t = m.tactics.seconds();
    expect(timer.on).toBe(true);
    m.destroy();
    expect(timer.on).toBe(false);
    expect(m.running()).toBe(false);
    m.room.tick();
    expect(m.tactics.seconds()).toBe(t);
  });
});
