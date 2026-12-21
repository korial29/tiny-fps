import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { TICK_HZ } from '../constants/core';
import type { Every } from '../types';
import { DROP_DELAY, MAX_SQUADS, SQUAD_TYPES } from './data';
import { createMatch } from './match';
import { recruitCost } from './recruit';

const every: Every = () => () => {};

/** A solo match on Highline deployed with `force`, the hero red. */
const deployed = (force: number[]) => {
  const m = createMatch({ seed: 3, side: 0 }, every);
  const c = join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  const send = (msg: object) => m.room.receive(c, JSON.stringify(msg));
  send({ t: 'ready', force });
  m.room.tick();
  return { room: m.room, t: m.tactics, send, mine: () => m.tactics.squads().filter(s => !s.team) };
};

describe('a new squad bought during the match', () => {
  it('costs the kind’s price while a slot is free', () => {
    expect(recruitCost(1, 0, SQUAD_TYPES)).toBe(SQUAD_TYPES[0].cost);
    expect(recruitCost(MAX_SQUADS, 0, SQUAD_TYPES)).toBe(Infinity);
    expect(recruitCost(1, 9, SQUAD_TYPES)).toBe(Infinity);
  });

  it('lands by the dropship in its class, and takes orders', () => {
    const { room, t, send, mine } = deployed([1]);
    const before = t.bank()[0];
    send({ t: 'recruit', kind: 2 });
    expect(before - t.bank()[0]).toBeCloseTo(SQUAD_TYPES[2].cost);
    const sq = mine()[1];
    expect(sq).toMatchObject({ n: 1, type: 2, role: SQUAD_TYPES[2].role });
    expect(sq.ids).toHaveLength(SQUAD_TYPES[2].size);
    // Undrawn, down and with nothing more to buy till the dropship lands.
    expect(sq.ids.every(id => t.benched(id) && !t.alive(id))).toBe(true);
    expect(t.priceOf(sq)).toBe(Infinity);
    let up = 0;
    for (let k = 0; k <= DROP_DELAY * TICK_HZ + 1 && !up; k++) {
      room.tick();
      up = t.up(sq);
    }
    expect(up).toBe(4);
    expect(sq.ids.some(id => t.benched(id))).toBe(false);
    expect(
      room.players().filter(p => sq.ids.includes(p.info.id) && p.info.role === sq.role),
    ).toHaveLength(4);
    send({ t: 'order', squads: [1], kind: 'move', to: [1, 2, 3] });
    expect(sq.command).toEqual({ kind: 'move', at: [1, 2, 3] });
  });

  it('is refused without the points, past the last slot, and to the AI’s seat', () => {
    const { t, send, mine } = deployed([1]);
    t.bank()[0] = 10;
    send({ t: 'recruit', kind: 0 });
    expect(mine()).toHaveLength(1);
    t.bank()[0] = 10_000;
    for (let k = 0; k < 5; k++) {
      send({ t: 'recruit', kind: 0 });
    }
    expect(mine()).toHaveLength(MAX_SQUADS);
    expect(new Set(mine().flatMap(s => s.ids)).size).toBe(3 + 3 * 4);
    t.bank()[1] = 10_000;
    expect(t.recruit(1, 0)).toBe(false);
  });

  it('keeps its side in the match while in flight, its last fighters down', () => {
    const { room, t, send, mine } = deployed([1]);
    send({ t: 'recruit', kind: 0 });
    for (const id of mine()[0].ids) {
      t.alive(id)!.down = 1;
    }
    room.tick();
    expect(t.sides()[0]).toBe(0);
    expect(t.result()).toBeUndefined();
    for (let k = 0; k <= DROP_DELAY * TICK_HZ + 1; k++) {
      room.tick();
    }
    expect(t.up(mine()[1])).toBeGreaterThan(0);
    expect(t.result()).toBeUndefined();
  });
});
