import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../src/shared/constants/core';
import { Room } from '../../src/shared/room';
import { join } from '../../test/bot';
import { DROP_DELAY, REBUY, TOP_UP } from './data';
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
