import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../src/shared/constants/core';
import { Room } from '../../src/shared/room';
import { join } from '../../test/bot';
import { DROP_DELAY, GENERATOR_CUT, REBUY, TOP_UP } from './data';
import { landingOf } from './reinforce';
import { createTactics } from './tactics';

const setUp = () => {
  const room = new Room({ map: 'highline', bots: 24, maxPlayers: 24, botSkill: 4 });
  join(room, 'hero');
  const t = createTactics(room, 'highline');
  const tick = room.tick.bind(room);
  room.tick = () => {
    tick();
    t.after();
  };
  t.setup(room.players().find(p => !p.bot)!.info.id);
  const sq = t.squads().filter(s => s.team === t.team())[1];
  return { room, t, sq };
};

describe('the squads’ commands', () => {
  it('stops a squad on its way: each holds where he stands, the panel says stop', () => {
    const { room, t, sq } = setUp();
    t.move(sq, [44, 17.2, 120]);
    for (let k = 0; k < 3 * TICK_HZ; k++) {
      room.tick();
    }
    t.stop(sq);
    expect(sq.command).toMatchObject({ kind: 'hold', why: 'stop' });
    for (const id of sq.ids) {
      const p = t.alive(id)!;
      expect(room.orders.get(id)!.to).toEqual([p.x, p.y, p.z]);
    }
  });

  it('takes cover from the threat at a key: the panel says cover, no order goes off the roof', () => {
    const { room, t, sq } = setUp();
    t.cover(sq);
    expect(sq.command).toMatchObject({ kind: 'hold', why: 'cover' });
    for (const id of sq.ids) {
      expect(Math.abs(room.orders.get(id)!.to[1] - t.alive(id)!.y)).toBeLessThan(0.6);
    }
  });

  it('cycles the formation and lays the order again in it', () => {
    const { room, t, sq } = setUp();
    t.move(sq, [26, 26, 228], 0);
    t.formation(sq);
    expect(sq.formation).toBe('line');
    const zs = sq.ids.map(id => room.orders.get(id)!.to[2].toFixed(1));
    expect(new Set(zs).size).toBe(1);
  });
});

describe('the reinforcements', () => {
  const down = (room: Room, ids: number[]) => {
    for (const p of room.players().filter(q => ids.includes(q.info.id))) {
      p.state.hp = 0;
      p.state.down = 120;
    }
    room.tick();
  };

  it('earns each second, tops up a squad 15 s after the call, and the newcomers take its order', () => {
    const { room, t, sq } = setUp();
    for (let k = 0; k < TICK_HZ; k++) {
      room.tick();
    }
    expect(t.bank()[sq.team]).toBeCloseTo(t.income(sq.team), 1);
    const lost = sq.ids.slice(0, 2);
    down(room, lost);
    expect(t.priceOf(sq)).toBe(TOP_UP);
    expect(t.buy(sq)).toBe(false);
    t.bank()[sq.team] = TOP_UP + 1;
    expect(t.buy(sq)).toBe(true);
    expect(t.bank()[sq.team]).toBeCloseTo(1, 3);
    expect(t.priceOf(sq)).toBe(Infinity);
    for (let k = 0; k < DROP_DELAY * TICK_HZ - 2; k++) {
      room.tick();
    }
    expect(lost.some(id => t.alive(id))).toBe(false);
    room.tick();
    room.tick();
    const zone = landingOf(room.world, sq.team);
    for (const id of lost) {
      const p = t.alive(id)!;
      expect(Math.hypot(p.x - zone[0], p.z - zone[2])).toBeLessThan(8);
      expect(room.orders.get(id)).toBeDefined();
    }
    expect(t.bought()[sq.team]).toBe(1);
    // Back up, and no death counted for the landing: they stay up on the next ticks.
    room.tick();
    expect(lost.every(id => t.alive(id))).toBe(true);
  });

  it('queues a second drop behind one under way, never more than the squad', () => {
    const { room, t, sq } = setUp();
    down(room, sq.ids.slice(0, 2));
    t.bank()[sq.team] = 100;
    expect(t.buy(sq)).toBe(true);
    expect(t.priceOf(sq)).toBe(Infinity);
    down(room, sq.ids.slice(2, 3));
    expect(t.priceOf(sq)).toBe(TOP_UP);
    expect(t.buy(sq)).toBe(true);
    expect(t.drops().map(d => d.ids.length)).toEqual([2, 1]);
    expect(t.buy(sq)).toBe(false);
    for (let k = 0; k < DROP_DELAY * TICK_HZ + 2; k++) {
      room.tick();
    }
    expect(sq.ids.filter(id => t.alive(id)).length).toBe(4);
  });

  it('buys a wiped squad back whole', () => {
    const { room, t, sq } = setUp();
    down(room, sq.ids);
    expect(t.priceOf(sq)).toBe(REBUY);
    t.bank()[sq.team] = REBUY;
    expect(t.buy(sq)).toBe(true);
    for (let k = 0; k < DROP_DELAY * TICK_HZ + 1; k++) {
      room.tick();
    }
    expect(sq.ids.every(id => t.alive(id))).toBe(true);
  });
});

describe('the buildings’ bonuses', () => {
  const own = (t: ReturnType<typeof setUp>['t'], k: number, team: number) => {
    Object.assign(t.points()[k], { owner: team, bar: team ? -1 : 1 });
  };

  it('hides the enemy far from ours, and the relay (A) shows him', () => {
    const { room, t } = setUp();
    const team = t.team();
    const foe = room.players().find(p => p.info.team !== team)!;
    for (let k = 0; k < TICK_HZ; k++) {
      room.tick();
    }
    expect(t.sees(team, foe.info.id)).toBe(false);
    own(t, 0, team);
    for (let k = 0; k < TICK_HZ; k++) {
      room.tick();
    }
    expect(t.sees(team, foe.info.id)).toBe(true);
    expect(t.sees(1 - team, room.players().find(p => p.info.team === team)!.info.id)).toBe(false);
  });

  it('cuts the price with the generator (B), and lands on the pad (C) with Shift', () => {
    const { room, t, sq } = setUp();
    for (const p of room.players().filter(q => sq.ids.slice(0, 2).includes(q.info.id))) {
      p.state.down = 120;
    }
    room.tick();
    expect(t.priceOf(sq)).toBe(TOP_UP);
    own(t, 1, sq.team);
    own(t, 2, sq.team);
    expect(t.priceOf(sq)).toBe(TOP_UP * (1 - GENERATOR_CUT));
    t.bank()[sq.team] = TOP_UP;
    expect(t.buy(sq, true)).toBe(true);
    expect(t.bank()[sq.team]).toBeCloseTo(TOP_UP * GENERATOR_CUT, 3);
    expect(t.drops()[0].at).toEqual(t.points()[2].at);
  });
});

describe('the enemy commander’s reinforcements', () => {
  it('buys its weakest squad back when it can pay, on the pad (C) when it holds it', () => {
    const { room, t } = setUp();
    const foe = t.squads().filter(s => s.team !== t.team());
    for (const p of room.players().filter(q => foe[2].ids.includes(q.info.id))) {
      p.state.down = 120;
    }
    Object.assign(t.points()[2], { owner: foe[2].team, bar: foe[2].team ? -1 : 1 });
    t.bank()[foe[2].team] = REBUY + 5;
    for (let k = 0; k < 5 * TICK_HZ; k++) {
      room.tick();
    }
    expect(t.bought()[foe[2].team]).toBe(1);
    expect(t.bank()[foe[2].team]).toBeLessThan(REBUY);
    expect(t.drops()[0]).toMatchObject({ n: foe[2].n, at: t.points()[2].at });
  });
});
