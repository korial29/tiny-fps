import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { TICK_HZ } from '../constants/core';
import type { Every } from '../types';
import { DROP_DELAY, GENERATOR_CUT, MAX_SQUADS, SQUAD_TYPES, TRAIN_TIME } from './data';
import { createMatch } from './match';
import { recruitCost } from './recruit';

const every: Every = () => () => {};

/** A solo match on Highline deployed with `force`, the hero red. */
const deployed = (force: number[]) => {
  const m = createMatch({ seed: 3, side: 0, player: { force }, enemy: { force: [0, 1] } }, every);
  const c = join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  const send = (msg: object) => m.room.receive(c, JSON.stringify(msg));
  send({ t: 'ready' });
  m.room.tick();
  const run = (seconds: number) => {
    for (let k = 0; k < seconds * TICK_HZ; k++) {
      m.room.tick();
    }
  };
  return {
    room: m.room,
    run,
    t: m.tactics,
    send,
    mine: () => m.tactics.squads().filter(s => !s.team),
  };
};

describe('a new squad bought during the match', () => {
  it('costs the kind’s price while a slot is free', () => {
    expect(recruitCost(1, 0, SQUAD_TYPES)).toBe(SQUAD_TYPES[0].cost);
    expect(recruitCost(MAX_SQUADS, 0, SQUAD_TYPES)).toBe(Infinity);
    expect(recruitCost(1, 9, SQUAD_TYPES)).toBe(Infinity);
    expect(SQUAD_TYPES.map((_, k) => recruitCost(1, k, SQUAD_TYPES, true))).toEqual(
      SQUAD_TYPES.map(k => Math.round(k.cost * (1 - GENERATOR_CUT))),
    );
    expect(GENERATOR_CUT).toBeGreaterThan(0);
  });

  it('lands by the dropship in its class, and takes orders', () => {
    const { room, run, t, send, mine } = deployed([1]);
    const before = t.bank()[0];
    send({ t: 'recruit', kind: 2 });
    expect(before - t.bank()[0]).toBeCloseTo(SQUAD_TYPES[2].cost);
    // Loaded first, then in flight.
    expect(mine()).toHaveLength(1);
    run(TRAIN_TIME);
    const sq = mine()[1];
    expect(sq).toMatchObject({ n: 1, type: 2, role: SQUAD_TYPES[2].role });
    expect(sq.ids).toHaveLength(SQUAD_TYPES[2].size);
    // Undrawn and down till the dropship lands.
    expect(sq.ids.every(id => t.benched(id) && !t.alive(id))).toBe(true);
    let up = 0;
    for (let k = 0; k <= (DROP_DELAY - TRAIN_TIME) * TICK_HZ + 1 && !up; k++) {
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
    const { run, t, send, mine } = deployed([1]);
    t.bank()[0] = 10;
    send({ t: 'recruit', kind: 0 });
    expect(t.trainings(0)).toEqual([]);
    t.bank()[0] = 10_000;
    for (let k = 0; k < 5; k++) {
      send({ t: 'recruit', kind: 0 });
      run(TRAIN_TIME);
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
    // The first, lost while the next was loaded, left it its number.
    expect(mine().map(s => [s.n, s.wave])).toEqual([[0, 1]]);
    expect(t.up(mine()[0])).toBeGreaterThan(0);
    expect(t.result()).toBeUndefined();
  });
});

describe('a squad being loaded', () => {
  const cost = SQUAD_TYPES[0].cost;

  it('is held by a second click, goes on with a third, and lands DROP_DELAY of loading after', () => {
    const { run, t, send, mine } = deployed([1]);
    send({ t: 'recruit', kind: 0 });
    run(TRAIN_TIME / 2);
    expect(t.trainings(0)).toEqual([{ kind: 0, share: expect.closeTo(0.5, 1), paused: false }]);
    send({ t: 'recruit', kind: 0 });
    const { share } = t.trainings(0)[0];
    run(TRAIN_TIME * 2);
    expect(t.trainings(0)).toEqual([{ kind: 0, share, paused: true }]);
    expect(mine()).toHaveLength(1);
    send({ t: 'recruit', kind: 0 });
    run(TRAIN_TIME / 2);
    expect(t.trainings(0)).toEqual([]);
    expect(mine()).toHaveLength(2);
    expect(t.up(mine()[1])).toBe(0);
    run(DROP_DELAY - TRAIN_TIME + 0.1);
    expect(t.up(mine()[1])).toBeGreaterThan(0);
  });

  it('gives its points back when cancelled, and brings nobody', () => {
    const { run, t, send, mine } = deployed([1]);
    const before = t.bank()[0];
    send({ t: 'recruit', kind: 0 });
    expect(before - t.bank()[0]).toBeCloseTo(cost);
    send({ t: 'recruit', kind: 0, cancel: true });
    expect(t.bank()[0]).toBeCloseTo(before);
    // Nothing more to give back.
    send({ t: 'recruit', kind: 0, cancel: true });
    expect(t.bank()[0]).toBeCloseTo(before);
    run(DROP_DELAY);
    expect(mine()).toHaveLength(1);
  });

  it('costs GENERATOR_CUT less with the generator, and gives back what was paid once it is lost', () => {
    const { t, send } = deployed([1]);
    const own = (owner: number) => Object.assign(t.points()[1], { owner, bar: owner ? 0 : 1 });
    t.bank()[0] = 200;
    const cut = Math.round(cost * (1 - GENERATOR_CUT));
    own(0);
    expect(t.squadPrice(0, 0)).toBe(cut);
    send({ t: 'recruit', kind: 0 });
    expect(t.bank()[0]).toBe(200 - cut);
    own(-1);
    expect(t.squadPrice(0, 0)).toBe(cost);
    send({ t: 'recruit', kind: 0, cancel: true });
    expect(t.bank()[0]).toBe(200);
  });

  it('keeps a slot, each kind its own', () => {
    const { t, send } = deployed([1, 1]);
    t.bank()[0] = 10_000;
    for (const kind of [0, 1, 2]) {
      send({ t: 'recruit', kind });
    }
    expect(t.trainings(0).map(j => j.kind)).toEqual([0, 1]);
  });

  it('held, still keeps its side in the match (the user, 2026-12-24)', () => {
    const { room, t, send, mine } = deployed([1]);
    send({ t: 'recruit', kind: 0 });
    send({ t: 'recruit', kind: 0 });
    for (const id of mine()[0].ids) {
      t.alive(id)!.down = 1;
    }
    t.bank()[0] = 0;
    room.tick();
    room.tick();
    expect(t.result()).toBeUndefined();
    // Cancelled with nothing to buy with, it is out.
    send({ t: 'recruit', kind: 0, cancel: true });
    t.bank()[0] = 0;
    room.tick();
    room.tick();
    expect(t.result()).toMatchObject({ winner: 1, reason: 'wipe' });
  });
});
