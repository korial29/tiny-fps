import { describe, expect, it } from 'vitest';
import { CHASE, orderGoal } from './order';
import type { Order } from './order';
import type { Seen } from './types';
import { Room } from '../room';
import { TICK_HZ } from '../constants/core';
import { spawn } from '../physics';
import { MODE } from '../types';
import { join, ticks } from '../../../test/bot';

const world = new Room({ map: 'highline' }).world;
const rest = () => spawn(0, world, 0);
const seen = (id: number, x: number, z: number, down = 0): Seen => ({
  id,
  team: 1,
  state: { ...rest(), id, x, y: 0, z, down },
});

describe('orderGoal', () => {
  const spot: Order = { to: [10, 0, 10] };

  it('goes to its spot, with no target and no chase', () => {
    expect(orderGoal(spot, [seen(4, 12, 12)], 4)).toEqual({ goal: [10, 0, 10], why: 'order' });
  });

  it('goes for the enemy the order names while he is up, else back to its spot', () => {
    const o = { ...spot, foe: 4 };
    expect(orderGoal(o, [seen(4, 50, 60)], -1)).toEqual({ goal: [50, 0, 60], why: 'order attack' });
    expect(orderGoal(o, [seen(4, 50, 60, 30)], -1).why).toBe('order');
  });

  it('chases the enemy it fights, aggressive, within CHASE of its spot', () => {
    const o = { ...spot, chase: true };
    expect(orderGoal(o, [seen(4, 20, 10)], 4)).toEqual({ goal: [20, 0, 10], why: 'order chase' });
    expect(orderGoal(o, [seen(4, 10 + CHASE + 1, 10)], 4).why).toBe('order');
    expect(orderGoal(o, [seen(4, 20, 10)], -1).why).toBe('order');
  });
});

describe('Room.orders', () => {
  /** Highline's plaza dais, on the centre line. */
  const DAIS: [number, number, number] = [44, 17.2, 120];

  it('sends an ordered bot to its spot, and lets it go back to the flags once the order is gone', () => {
    // One bot and an idle person: nobody shoots it on its way.
    const room = new Room({ map: 'highline', bots: 2 });
    join(room, 'me');
    const bot = room.players().find(p => p.bot)!;
    room.orders.set(bot.info.id, { to: DAIS });
    ticks(room, 30 * TICK_HZ);
    const { x, y, z } = bot.state;
    expect(Math.hypot(x - DAIS[0], z - DAIS[2])).toBeLessThan(3);
    expect(Math.abs(y - DAIS[1])).toBeLessThan(0.5);
    expect(bot.bot!.view().why).toBe('order');
    room.orders.clear();
    ticks(room, 1);
    expect(bot.bot!.view().why).not.toMatch(/^order/);
  });
});

describe('Order.crouch', () => {
  it('keeps a bot low once it stands at its spot', () => {
    const room = new Room({ map: 'highline', bots: 2 });
    join(room, 'me');
    const bot = room.players().find(p => p.bot)!;
    // Behind its side's east air-conditioning unit, on its spawn roof (cover.ts): blue's is red's
    // mirrored across z 120.
    const spot: [number, number, number] = [43.5, 26, bot.info.team ? 14 : 226];
    room.orders.set(bot.info.id, { to: spot, crouch: true });
    ticks(room, 20 * TICK_HZ);
    expect(Math.hypot(bot.state.x - spot[0], bot.state.z - spot[2])).toBeLessThan(1.2);
    expect(bot.state.mode).toBe(MODE.CROUCH);
  });
});
