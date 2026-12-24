// A jeep loaded by a commander's page, as a squad is (loading.ts), in a real match on an open map.
import { describe, expect, it } from 'vitest';
import { join } from '../../../../test/bot';
import { TICK_HZ } from '../../constants/core';
import { decodeTactics, encodeTactics } from '../../protocol/tactics';
import { NOBODY } from '../../types';
import type { Every } from '../../types';
import { DROP_DELAY, FLIGHT_TIME, MAX_SQUADS, TRAIN_TIME } from '../data';
import { createMatch } from '../match';
import { frameOf } from '../view';
import { JEEP, PLANE, SLOTS } from './data';
import { isCrew } from './fleet';

const every: Every = () => () => {};

const start = (red: number[] = [], blue: 'human' | 'ai' = 'human') => {
  const m = createMatch({ map: 'highline', seed: 5, open: 1 }, every);
  const c = join(m.room, 'hero');
  m.start();
  const t = m.tactics;
  t.setupSeats([
    { kind: 'human', hero: m.human()!.info.id, force: [0], vehicles: red },
    { kind: blue, force: [0] },
  ]);
  m.go();
  const ticks = (n: number) => {
    for (let k = 0; k < n; k++) {
      m.room.tick();
    }
  };
  return {
    room: m.room,
    t,
    f: t.fleet!,
    ticks,
    run: (seconds: number) => ticks(seconds * TICK_HZ),
    bank: () => t.bank() as number[],
    of: (slot: number, team = 0) => t.fleet!.list()[team * SLOTS + slot],
    send: (msg: object) => m.room.receive(c, JSON.stringify({ t: 'garage', kind: JEEP, ...msg })),
    frame: (team: number) => decodeTactics(encodeTactics(frameOf(m.room, t, team)))!,
  };
};

describe('a jeep being loaded', () => {
  it('is paid by the click, then on its way, and lands DROP_DELAY after it', () => {
    const { t, f, of, send, bank, run, ticks } = start([JEEP]);
    const before = bank()[0];
    send({});
    expect(before - bank()[0]).toBeCloseTo(50);
    expect([of(1).state, t.vehicleLoading(0)]).toEqual([
      'none',
      { kind: JEEP, share: 0, paused: false },
    ]);
    run(TRAIN_TIME);
    expect([of(1).state, f.left(of(1)), t.vehicleLoading(0)]).toEqual([
      'due',
      FLIGHT_TIME,
      undefined,
    ]);
    ticks((DROP_DELAY - TRAIN_TIME) * TICK_HZ - 2);
    expect(of(1).state).toBe('due');
    ticks(4);
    expect([of(1).state, f.bought()[0]]).toEqual(['up', 2]);
  });

  it('is held by a second click and goes on with a third', () => {
    const { t, of, send, run } = start();
    send({});
    run(TRAIN_TIME / 2);
    send({});
    const { share } = t.vehicleLoading(0)!;
    expect(share).toBeCloseTo(0.5, 1);
    run(2 * TRAIN_TIME);
    expect(t.vehicleLoading(0)).toEqual({ kind: JEEP, share, paused: true });
    expect(of(0).state).toBe('none');
    send({});
    run(TRAIN_TIME / 2 + 0.1);
    expect(of(0).state).toBe('due');
  });

  it('gives back what was paid and no more, its price changed since', () => {
    const { t, f, room, of, send, bank, ticks } = start([JEEP]);
    const before = bank()[0];
    send({});
    // The jeep in the field is lost: the next would cost half.
    room.wreck(f.rover(of(0)), NOBODY, 1);
    ticks(1);
    expect(f.priceOf(0, JEEP)).toBe(25);
    const earned = bank()[0] - (before - 50);
    send({ cancel: true });
    expect(bank()[0]).toBeCloseTo(before + earned);
    // The lost one's place, bought at half: half comes back.
    send({});
    expect(bank()[0]).toBeCloseTo(before + earned - 25);
    send({ cancel: true });
    send({ cancel: true });
    expect(bank()[0]).toBeCloseTo(before + earned);
    expect([t.vehicleLoading(0), of(0).state, f.bought()[0]]).toEqual([undefined, 'lost', 1]);
  });

  it('keeps one of the two places, and no squad slot', () => {
    const { t, f, send, bank } = start([JEEP]);
    bank()[0] = 10_000;
    send({});
    expect([f.priceOf(0, JEEP), f.buy(0, JEEP)]).toEqual([Infinity, false]);
    for (let kind = 0; kind < MAX_SQUADS - 1; kind++) {
      expect(t.recruit(0, kind)).toBe(true);
    }
    send({ cancel: true });
    expect(f.priceOf(0, JEEP)).toBe(50);
    const full = start([JEEP, JEEP]);
    full.bank()[0] = 10_000;
    full.send({});
    expect(full.t.vehicleLoading(0)).toBeUndefined();
  });

  it('keeps its side in the match while it runs, not while it is held', () => {
    for (const held of [false, true]) {
      const { bank, t, room, send, ticks } = start();
      send({});
      if (held) {
        send({});
      }
      for (const p of room.players()) {
        if (!p.info.team && !isCrew(p.info.id)) {
          p.state.down = 1;
        }
      }
      // Nothing left to buy a squad with.
      bank()[0] = 0;
      ticks(2);
      expect(!!t.result()).toBe(held);
    }
  });

  it('is refused to the AI’s seat, and no plane is for sale', () => {
    const { t, bank } = start([], 'ai');
    bank().fill(10_000);
    expect([t.buyVehicle(1, JEEP), t.buyVehicle(0, PLANE)]).toEqual([false, false]);
    expect([t.vehicleLoading(0), t.vehicleLoading(1)]).toEqual([undefined, undefined]);
  });

  it('is told to its own side alone, and gone with a new match', () => {
    const { t, send, run, frame, f } = start();
    send({});
    run(TRAIN_TIME / 2);
    expect(frame(0).loading).toEqual({
      kind: JEEP,
      share: expect.closeTo(0.5, 1),
      paused: false,
    });
    expect(frame(1)).not.toHaveProperty('loading');
    t.setupSeats([
      { kind: 'human', force: [0] },
      { kind: 'human', force: [0] },
    ]);
    expect([t.vehicleLoading(0), f.priceOf(0, JEEP)]).toEqual([undefined, 50]);
  });
});
