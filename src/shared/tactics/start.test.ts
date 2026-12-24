// How a match starts and builds (the user, 2026-12-24): a squad of Scouts a side, a jeep where there
// are motor pools, the rest of the budget banked; the wipe that waits for what may still be bought;
// the AI commander that builds an army as a person does.
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { TICK_HZ } from '../constants/core';
import type { Every } from '../types';
import { DEATH_VIEW, DROP_DELAY, FIRST, MAX_SQUADS, SQUAD_TYPES } from './data';
import type { Kinds } from './data';
import { createMatch } from './match';
import type { TacticsOptions } from './match';
import { JEEP } from './vehicles/data';

const every: Every = () => () => {};
const [ASSAULT, SCOUTS, HEAVY] = [0, 1, 2];

const start = (o: TacticsOptions = {}) => {
  const m = createMatch({ seed: 3, side: 0, ...o }, every);
  const c = join(m.room, 'hero');
  m.seat();
  m.start();
  const t = m.tactics;
  t.setup(m.human()!.info.id);
  m.room.receive(c, JSON.stringify({ t: 'ready' }));
  const { room } = m;
  const run = (seconds: number, each?: () => void) => {
    for (let k = 0; k < Math.ceil(seconds * TICK_HZ); k++) {
      each?.();
      room.tick();
    }
  };
  const of = (team: number) => t.squads().filter(s => s.team === team);
  /** Everyone of `team` up now, down. */
  const wipe = (team: number) => {
    for (const p of room.players()) {
      if (p.info.team === team && t.alive(p.info.id)) {
        Object.assign(p.state, { hp: 0, down: 60 });
      }
    }
  };
  /** No fight and no income: everyone kept up, no point taken. */
  const calm = () => {
    for (const p of room.players()) {
      if (t.alive(p.info.id)) {
        p.state.hp = 20;
      }
    }
    t.points().forEach(p => Object.assign(p, { owner: -1, bar: 0 }));
  };
  const send = (msg: object) => room.receive(c, JSON.stringify(msg));
  return { m, t, room, run, of, wipe, calm, send, bank: t.bank() as number[] };
};

describe('the start of a match', () => {
  it('is a squad of Scouts a side, the rest of its budget banked', () => {
    const { t, room, of, bank } = start();
    expect(room.held).toBe(false);
    for (const team of [0, 1]) {
      expect(of(team).map(s => [s.type, t.kindOf(s).name, s.ids.length])).toEqual([
        [SCOUTS, FIRST, 3],
      ]);
    }
    expect(bank).toEqual([240, 240]);
    expect(t.fleet).toBeUndefined();
  });

  it('adds a jeep each where there are motor pools, at its list price', () => {
    const { t, room, of, bank } = start({ open: 1 });
    expect(bank).toEqual([190, 190]);
    expect(t.garages()).toEqual([[JEEP], [JEEP]]);
    room.tick();
    expect([of(0).length, of(1).length]).toEqual([1, 1]);
    expect(t.fleet!.living().map(v => [v.team, v.kind])).toEqual([
      [0, JEEP],
      [1, JEEP],
    ]);
  });

  it('takes each side’s own kind and budget, in a conquest’s offensive', () => {
    const [assault, scouts, heavy] = SQUAD_TYPES;
    const mine: Kinds = [heavy, assault, { ...scouts, role: 0, cost: 70 }];
    const { t, of, bank } = start({
      defend: true,
      player: { budget: 182, kinds: mine },
      enemy: { budget: 200, kinds: SQUAD_TYPES },
    });
    expect([of(0)[0].type, of(1)[0].type]).toEqual([2, SCOUTS]);
    expect(t.kindOf(of(0)[0])).toBe(mine[2]);
    expect(bank).toEqual([182 - 70, 260 - 60]);
  });

  it('is the same of the next match on the page', () => {
    const { t, room, m, run } = start();
    room.ctf.score = [10_000, 0];
    run(0.1);
    expect(t.result()).toBeDefined();
    for (let k = 0; k < 60 * TICK_HZ && t.result(); k++) {
      m.room.tick();
    }
    expect(t.result()).toBeUndefined();
    expect(t.forces()).toEqual([[SCOUTS], [SCOUTS]]);
    expect(t.bank()[0]).toBeCloseTo(240, 0);
  });
});

describe('a side with nobody up', () => {
  it('plays on while it can pay for its cheapest squad, and loses when it cannot', () => {
    const { t, run, wipe, bank } = start();
    run(0.1);
    wipe(0);
    bank[0] = 60;
    run(1);
    expect([t.sides()[0], t.result()]).toEqual([0, undefined]);
    bank[0] = 20;
    run(0.1);
    expect(t.result()).toMatchObject({ winner: 1, reason: 'wipe' });
  });

  it('plays on while a squad loads, held too, its bank empty', () => {
    const { t, run, wipe, bank, send } = start();
    run(0.1);
    bank[0] = 60;
    send({ t: 'recruit', kind: SCOUTS });
    send({ t: 'recruit', kind: SCOUTS });
    expect(t.trainings(0)).toMatchObject([{ paused: true }]);
    wipe(0);
    bank[0] = 0;
    run(0.5, () => (bank[0] = 0));
    expect(t.result()).toBeUndefined();
  });

  it('may buy, and its hero comes back in the first squad that lands', () => {
    const { t, run, wipe, send, calm, bank } = start();
    run(0.1);
    wipe(0);
    run(DEATH_VIEW + 0.5, calm);
    expect(t.heroStatus()).toBe('none');
    // His seat still knows him: the page keeps its panel, the room takes his orders to buy.
    expect(t.hero()).toBeDefined();
    bank[0] = 110;
    send({ t: 'recruit', kind: HEAVY });
    expect(t.trainings(0)).toMatchObject([{ kind: HEAVY }]);
    run(DROP_DELAY + 1, calm);
    expect(t.sides()[0]).toBe(4);
    expect(t.heroStatus()).toBe('up');
    expect(t.squads().find(s => s.team === 0)!.ids).toContain(t.hero());
  });
});

describe('the AI commander', () => {
  it('builds from the start, one of each kind first, the dearest first, up to its slots', () => {
    const { t, run, calm, of, bank } = start();
    run(0.1, calm);
    // 240: the Heavy and the Assault it lacks, no second Scouts with the 50 left.
    expect(t.trainings(1).map(j => j.kind)).toEqual([HEAVY, ASSAULT]);
    expect(bank[1]).toBeLessThan(60);
    // The fourth, once it has saved for it: the one kind it is not loading.
    run(DROP_DELAY + 1, calm);
    expect(new Set(of(1).map(s => s.type))).toEqual(new Set([ASSAULT, SCOUTS, HEAVY]));
    bank[1] = 1000;
    run(DROP_DELAY + 2, calm);
    expect(of(1)).toHaveLength(MAX_SQUADS);
    expect(t.trainings(1)).toEqual([]);
  });

  it('keeps its Scouts home until the first squad it bought is there', () => {
    const { t, run, calm, of } = start();
    run(DROP_DELAY - 1, calm);
    expect(of(1)[0].command.kind).toBe('hold');
    run(6, calm);
    expect(of(1).filter(s => t.up(s)).length).toBeGreaterThan(1);
    expect(of(1).some(s => s.command.kind === 'move')).toBe(true);
  });

  it('buys a jeep only with three squads up', () => {
    const { t, run, calm, of, bank } = start({ open: 1 });
    let early = 0;
    run(50, () => {
      calm();
      bank[1] = Math.max(bank[1], of(1).length < 3 ? 0 : 1000);
      early += +(of(1).length < 3 && !!t.vehicleLoading(1));
    });
    expect(early).toBe(0);
    expect(t.fleet!.living().filter(v => v.team === 1).length).toBeGreaterThan(1);
  }, 30_000);
});
