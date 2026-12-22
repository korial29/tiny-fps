// The AI commander with vehicles: it sends its plane over the field and its jeep to the front, buys
// one with points to spare, and never past its bank or its two places.
import { expect, it } from 'vitest';
import { join } from '../../../../test/bot';
import { TICK_HZ } from '../../constants/core';
import type { Every } from '../../types';
import { createMatch } from '../match';
import { MAX_VEHICLES, REST } from './data';

const every: Every = () => () => {};

it('uses what it has, and buys another once its bank allows', () => {
  const m = createMatch({ map: 'highline', seed: 6, open: 12 }, every);
  join(m.room, 'hero');
  m.start();
  const t = m.tactics;
  t.setupSeats([{ kind: 'ai' }, { kind: 'ai' }]);
  m.go();
  const f = t.fleet!;
  const bank = t.bank() as number[];
  // A side with everyone up and a full bank has nothing else to buy.
  const rest = () => {
    for (const p of m.room.players()) {
      if (t.alive(p.info.id)) {
        p.state.hp = 20;
      }
    }
  };
  bank.fill(500);
  const orders = new Set<string>();
  let least = Infinity;
  for (let k = 0; k < (REST + 20) * TICK_HZ; k++) {
    rest();
    m.room.tick();
    least = Math.min(least, ...bank);
    for (const v of f.list()) {
      if (v.state === 'up') {
        orders.add(`${v.kind}:${v.command.kind}`);
      }
    }
  }
  expect(f.bought().some((n, team) => n > t.garages()[team].length)).toBe(true);
  expect(least).toBeGreaterThanOrEqual(0);
  for (const team of [0, 1]) {
    expect(f.living().filter(v => v.team === team).length).toBeLessThanOrEqual(MAX_VEHICLES);
  }
  expect([...orders].some(o => /patrol|move|attack/.test(o))).toBe(true);
  // The seats are the AI's: no page orders or buys for them.
  expect(t.buyVehicle(0, 0)).toBe(false);
  expect(t.vehicleOrder(0, 0, { kind: 'stop' })).toBe(false);
}, 60_000);
