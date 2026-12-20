import { describe, expect, it } from 'vitest';
import { END_SCREEN, TICK_HZ } from '../../src/shared/constants/core';
import type { Every } from '../../src/shared/types';
import { join } from '../../test/bot';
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
