import { FULL_FORCES } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { Room } from '../room';
import { join } from '../../../test/bot';
import { DEATH_VIEW, TRAIN_TIME } from './data';
import { createTactics } from './tactics';

const setUp = () => {
  const room = new Room({ map: 'highline', bots: 32, maxPlayers: 32, botSkill: 4 });
  join(room, 'hero');
  const t = createTactics(room, 'highline', 3, FULL_FORCES);
  const tick = room.tick.bind(room);
  room.tick = () => {
    tick();
    t.after();
  };
  const id = room.players().find(p => !p.bot)!.info.id;
  t.setup(id);
  room.tick();
  const me = () => room.players().find(p => p.info.id === id)!;
  /** Puts a fighter down where he stands. */
  const fell = (k: number) => {
    const p = room.players().find(q => q.info.id === k)!;
    p.state.down = 60;
    p.state.hp = 0;
  };
  const ticks = (s: number) => {
    for (let k = 0; k < s * TICK_HZ; k++) {
      room.tick();
    }
  };
  return { room, t, id, me, fell, ticks };
};

describe('the hero’s takeover', () => {
  it('takes the nearest fighter of his squad up once the death view is over', () => {
    const { t, id, me, fell, ticks } = setUp();
    const sq = t.squads().find(s => s.ids.includes(id))!;
    const mates = sq.ids.filter(k => k !== id);
    const at = (k: number) => {
      const p = t.alive(k)!;
      return Math.hypot(p.x - me().state.x, p.z - me().state.z);
    };
    const heir = [...mates].sort((a, b) => at(a) - at(b))[0];
    const there = { x: t.alive(heir)!.x, z: t.alive(heir)!.z };
    fell(id);
    ticks(DEATH_VIEW / 2);
    expect(t.heroStatus()).toBe('dying');
    expect(t.alive(id)).toBeUndefined();
    ticks(DEATH_VIEW / 2 + 0.2);
    expect(t.heroStatus()).toBe('up');
    expect(t.heroDowns()).toBe(1);
    expect(t.sinceTakeover()).toBeLessThan(1);
    // His id stands where the heir stood, in the heir's squad; the heir lies where the hero fell.
    const p = t.alive(id)!;
    expect(me().info.team).toBe(t.team());
    expect(Math.hypot(p.x - there.x, p.z - there.z)).toBeLessThan(3);
    expect(t.alive(heir)).toBeUndefined();
    expect(t.hero()).toBe(id);
    expect(sq.ids).toContain(id);
  });

  it('leaves him without a body while none of his army is up, until a drop lands', () => {
    const { room, t, id, fell, ticks } = setUp();
    const mine = t.squads().filter(s => s.team === t.team());
    // A squad bought before the last of them falls keeps the match on.
    t.bank()[t.team()] = 1000;
    expect(t.recruit(t.team(), 0)).toBe(true);
    ticks(TRAIN_TIME);
    for (const k of mine.flatMap(s => s.ids)) {
      fell(k);
    }
    ticks(DEATH_VIEW + 0.5);
    expect(t.heroStatus()).toBe('none');
    // It lands, and gives him a body again.
    ticks(20);
    expect(t.heroStatus()).toBe('up');
    expect(t.alive(id)).toBeDefined();
    expect(room.players().find(p => p.info.id === id)!.info.role).toBe(
      t.squads().find(s => s.ids.includes(id))!.role,
    );
    expect(t.heroDowns()).toBe(1);
  });

  it('takes the nearest fighter of another squad once his own is lost', () => {
    const { room, t, id, fell, ticks } = setUp();
    const own = t.squads().find(s => s.ids.includes(id))!;
    own.ids.forEach(fell);
    room.tick();
    expect(t.squads()).not.toContain(own);
    ticks(DEATH_VIEW + 0.2);
    expect(t.heroStatus()).toBe('up');
    const now = t.squads().find(s => s.ids.includes(id))!;
    expect(now.team).toBe(t.team());
    expect(t.benched(id)).toBe(false);
    expect(t.lost().map(l => l.squad)).toEqual([own]);
  });
});
