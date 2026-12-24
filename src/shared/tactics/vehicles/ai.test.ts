// The AI commander with vehicles: it sends its plane over the field and its jeep to the front, buys
// jeeps alone, with points to spare, and never past its bank or its two places.
import { expect, it } from 'vitest';
import { join } from '../../../../test/bot';
import { TICK_HZ } from '../../constants/core';
import type { Every } from '../../types';
import { COMMAND_EVERY } from '../data';
import { createMatch } from '../match';
import { createPilots } from './ai';
import { JEEP, MAX_VEHICLES, PLANE, REST } from './data';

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
  f.grant(1);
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
  expect(orders.has(`${PLANE}:patrol`) || orders.has(`${PLANE}:attack`)).toBe(true);
  expect(f.bought().some((n, team) => n > t.garages()[team].length)).toBe(true);
  expect(least).toBeGreaterThanOrEqual(0);
  for (const team of [0, 1]) {
    expect(f.living().filter(v => v.team === team && v.kind === JEEP).length).toBeLessThanOrEqual(
      MAX_VEHICLES,
    );
  }
  expect(orders.has(`${JEEP}:move`) || orders.has(`${JEEP}:attack`)).toBe(true);
  // The seats are the AI's: no page orders or buys for them.
  expect(t.buyVehicle(0, 0)).toBe(false);
  expect(t.vehicleOrder(0, 0, { kind: 'stop' })).toBe(false);
}, 60_000);

it('buys jeeps alone, with three squads on the field, as many for both sides', () => {
  const kinds: number[][] = [[], []];
  let squads = [0, 0, 1, 1].map(team => ({ team }));
  const pilots = createPilots({
    fleet: {
      priceOf: () => 50,
      buy: (team: number, kind: number) => kinds[team].push(kind) > 0,
    },
    squads: () => squads,
    bank: [500, 500],
    reserve: () => 0,
  } as unknown as Parameters<typeof createPilots>[0]);
  const look = () => {
    for (let k = 0; k < (4 * REST) / COMMAND_EVERY; k++) {
      pilots.spend(0);
      pilots.spend(1);
    }
  };
  look();
  expect(kinds).toEqual([[], []]);
  squads = [0, 0, 0, 1, 1, 1].map(team => ({ team }));
  look();
  expect(kinds[0].slice(0, 3)).toEqual([JEEP, JEEP, JEEP]);
  expect(kinds[1]).toEqual(kinds[0]);
});
