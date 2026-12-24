// The squads lost (roll.ts; the user, 2026-12-24): off the field at once, their number, slot and
// bodies free for a new one, on the wire too, and still in the match's account.
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { TICK_HZ } from '../constants/core';
import { decodeTactics, encodeTactics } from '../protocol/tactics';
import type { Every } from '../types';
import { DROP_DELAY, SQUAD_TYPES, TRAIN_TIME, WIN_HOLD } from './data';
import { createMatch } from './match';
import type { TacticsResult } from './result';
import { createRoll } from './roll';
import type { Squad } from './squads';
import { frameOf } from './view';

const every: Every = () => () => {};

/** A solo match on Highline, the hero red with `force`, blue the AI's with `foe`. */
const deployed = (force: number[], foe: number[] = [0, 1]) => {
  const m = createMatch({ seed: 3, side: 0, enemy: { force: foe } }, every);
  const c = join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  const t = m.tactics;
  const send = (msg: object) => m.room.receive(c, JSON.stringify(msg));
  send({ t: 'ready', force });
  m.room.tick();
  const run = (seconds: number, each?: () => void) => {
    for (let k = 0; k < seconds * TICK_HZ; k++) {
      each?.();
      m.room.tick();
    }
  };
  const of = (team: number) => t.squads().filter(s => s.team === team);
  /** Squad `n` of `team` wiped out. */
  const wipe = (team: number, n: number) => {
    const { ids } = of(team).find(s => s.n === n)!;
    for (const p of m.room.players().filter(q => ids.includes(q.info.id))) {
      p.state.hp = 0;
      p.state.down = 60;
    }
    m.room.tick();
  };
  /** Everyone kept up. */
  const safe = () => {
    for (const p of m.room.players()) {
      if (t.alive(p.info.id)) {
        p.state.hp = 20;
      }
    }
  };
  return { m, room: m.room, t, send, run, of, wipe, safe };
};

describe('a squad lost', () => {
  it('frees its slot at once; the others keep their numbers, a new one takes the lowest free', () => {
    const { t, send, run, of, wipe, safe, room } = deployed([1, 1, 1, 1]);
    t.bank()[0] = 1000;
    send({ t: 'recruit', kind: 0 });
    expect(t.trainings(0)).toEqual([]);
    const third = of(0)[2];
    const ids = of(0)[1].ids;
    wipe(0, 1);
    expect(of(0).map(s => s.n)).toEqual([0, 2, 3]);
    expect(of(0)[1]).toBe(third);
    // Its fallen lie where they fell.
    expect(ids.some(id => t.benched(id))).toBe(false);
    // Its number takes no order now; the third's does.
    expect(t.order(0, 1, { kind: 'stop' })).toBe(false);
    expect(t.order(0, 2, { kind: 'stop' })).toBe(true);
    const bank = t.bank()[0];
    send({ t: 'recruit', kind: 2 });
    expect(bank - t.bank()[0]).toBe(SQUAD_TYPES[2].cost);
    run(DROP_DELAY + 0.1, safe);
    const fresh = of(0)[1];
    expect(of(0).map(s => [s.n, s.wave])).toEqual([
      [0, 0],
      [1, 1],
      [2, 0],
      [3, 0],
    ]);
    expect(t.up(fresh)).toBe(4);
    expect(new Set(of(0).flatMap(s => s.ids)).size).toBe(13);
    // Over the wire as on the host.
    const f = decodeTactics(encodeTactics(frameOf(room, t, 0)))!;
    expect(f.squads.map(q => [q.n, q.wave, q.type])).toEqual(of(0).map(s => [s.n, s.wave, s.type]));
  });

  it('gives its bodies to a new one when the side has no other left', () => {
    const { t, send, run, of, wipe, safe } = deployed([0, 0, 0, 1]);
    const ids = of(0)[2].ids;
    t.bank()[0] = 1000;
    wipe(0, 2);
    send({ t: 'recruit', kind: 0 });
    run(TRAIN_TIME, safe);
    const fresh = of(0)[2];
    // The one never deployed first, then the lost one's.
    expect(fresh.ids.filter(id => ids.includes(id))).toHaveLength(3);
    expect(fresh.ids.every(id => t.benched(id))).toBe(true);
    run(DROP_DELAY - TRAIN_TIME + 0.1, safe);
    expect(t.up(fresh)).toBe(4);
  });

  it('still counts at the end: nobody up, its kills its own, and lost for the stars', () => {
    const { m, room, t, send, run, of, wipe, safe } = deployed([0, 0, 0, 1]);
    const ends: TacticsResult[] = [];
    m.on('end', r => ends.push(r));
    const [a, b] = of(0)[2].ids;
    const tallied = (ids: number[]) =>
      room.ctf.tally().reduce((n, q) => n + (ids.includes(q.id) ? q.frags : 0), 0);
    room.ctf.frag(a);
    room.ctf.frag(a);
    room.ctf.frag(b);
    const before = tallied(of(0)[2].ids);
    t.bank()[0] = 1000;
    wipe(0, 2);
    send({ t: 'recruit', kind: 0 });
    run(DROP_DELAY + 0.1, safe);
    // The same bodies in a new squad, one more kill.
    expect(of(0)[2].ids).toContain(a);
    room.ctf.frag(a);
    for (const p of t.points()) {
      Object.assign(p, { owner: 0, bar: 1 });
    }
    t.held()[0] = WIN_HOLD - 0.5 / TICK_HZ;
    run(0.1);
    const { result, squadsLost, won } = ends[0];
    const fourth = result.squads.filter(q => q.team === 0 && q.n === 2);
    expect(fourth).toMatchObject([
      { up: 0, of: 4, kills: before },
      { up: 4, of: 4, kills: tallied(of(0)[2].ids) - before },
    ]);
    expect([won, squadsLost]).toEqual([true, 1]);
  });
});

describe('the AI commander', () => {
  it('buys the kind it lost anew, at a person’s price and delay, once it has saved up', () => {
    const { t, run, of, wipe, safe } = deployed([1], [0, 1, 1]);
    const foe = t.bank();
    foe[1] = 0;
    wipe(1, 0);
    expect(of(1).map(s => s.n)).toEqual([1, 2]);
    foe[1] = SQUAD_TYPES[0].cost - 1;
    const still = () => {
      safe();
      t.points().forEach(p => Object.assign(p, { owner: -1, bar: 0 }));
    };
    run(0.5, still);
    expect(t.trainings(1)).toEqual([]);
    run(1, still);
    expect(t.trainings(1)).toMatchObject([{ kind: 0, paused: false }]);
    expect(foe[1]).toBeLessThan(5);
    run(DROP_DELAY, still);
    expect(of(1).map(s => [s.n, s.type, t.up(s)])).toEqual([
      [0, 0, 4],
      [1, 1, 3],
      [2, 1, 3],
    ]);
    // Whole again: it buys no more than it deployed.
    foe[1] = 1000;
    run(1, still);
    expect(t.trainings(1)).toEqual([]);
  });

  it('takes the dearest it can pay for with one squad left', () => {
    const { t, run, wipe, safe } = deployed([1], [1, 2]);
    t.bank()[1] = 90;
    wipe(1, 1);
    run(0.1, safe);
    expect(t.trainings(1).map(j => j.kind)).toEqual([0]);
  });
});

describe('the kills', () => {
  it('stay with each squad through a takeover', () => {
    const squads = [{ team: 0, n: 0, wave: 0, type: 0, ids: [1] }] as unknown as Squad[];
    const frags = new Map([
      [1, 5],
      [9, 2],
    ]);
    const roll = createRoll({ squads: () => squads, frags: () => frags });
    // 9, a hero of a squad lost, takes 1's body and place.
    roll.swap(9, 1);
    squads[0].ids = [9];
    expect(roll.kills(squads[0])).toBe(5);
  });
});
