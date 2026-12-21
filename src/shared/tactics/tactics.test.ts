import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { Room } from '../room';
import { join } from '../../../test/bot';
import { BUDGET, DROP_DELAY, GENERATOR_CUT, RADAR_R, TOP_UP } from './data';
import type { Force } from './force';
import { costOfForce, enemyForce, rebuyOf } from './force';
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
  // The bank starts at the requisition's leftover: these tests count from nothing. The squad is
  // the Heavy's, four fighters, so that a top-up and a rebuy are the whole of its price list.
  t.bank().fill(0);
  const sq = t.squads().filter(s => s.team === t.team())[2];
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
    expect(t.priceOf(sq)).toBe(rebuyOf(sq.type));
    t.bank()[sq.team] = rebuyOf(sq.type);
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

  // The user's identical flanks (2026-12-21): A's radar and C's alike, RADAR_R round the flank.
  it('hides the enemy far from ours, and a flank held shows him near it', () => {
    const { room, t } = setUp();
    const team = t.team();
    const foe = room.players().find(p => p.info.team !== team)!;
    const C = t.points()[2].at;
    // On C, 150 m and more from our base: past our sight.
    Object.assign(foe.state, { x: C[0], y: C[1], z: C[2] });
    for (let k = 0; k < TICK_HZ / 2; k++) {
      room.tick();
    }
    expect(t.sees(team, foe.info.id)).toBe(false);
    own(t, 2, team);
    for (let k = 0; k < TICK_HZ / 2; k++) {
      room.tick();
    }
    expect(t.sees(team, foe.info.id)).toBe(true);
    expect(t.sees(1 - team, room.players().find(p => p.info.team === team)!.info.id)).toBe(false);
    for (const k of [0, 2]) {
      const at = t.points()[k].at;
      own(t, 0, -1);
      own(t, 2, -1);
      own(t, k, team);
      expect(t.onRadar(team, [at[0] + RADAR_R - 1, at[1], at[2]])).toBe(true);
      expect(t.onRadar(team, [at[0], at[1], at[2] + RADAR_R + 1])).toBe(false);
      expect(t.onRadar(1 - team, at)).toBe(false);
    }
  });

  it.each([0, 2])('cuts the price with the generator (B), and lands on flank %i with Shift', k => {
    const { room, t, sq } = setUp();
    for (const p of room.players().filter(q => sq.ids.slice(0, 2).includes(q.info.id))) {
      p.state.down = 120;
    }
    room.tick();
    expect(t.priceOf(sq)).toBe(TOP_UP);
    own(t, 1, sq.team);
    own(t, k, sq.team);
    expect(t.priceOf(sq)).toBe(TOP_UP * (1 - GENERATOR_CUT));
    t.bank()[sq.team] = TOP_UP;
    expect(t.buy(sq, true)).toBe(true);
    expect(t.bank()[sq.team]).toBeCloseTo(TOP_UP * GENERATOR_CUT, 3);
    expect(t.drops()[0].at).toEqual(t.points()[k].at);
  });
});

describe('the enemy commander’s reinforcements', () => {
  it.each([0, 2])(
    'buys its weakest squad back when it can pay, on flank %i when it holds it',
    k => {
      const { room, t } = setUp();
      const foe = t.squads().filter(s => s.team !== t.team());
      for (const p of room.players().filter(q => foe[2].ids.includes(q.info.id))) {
        p.state.down = 120;
      }
      Object.assign(t.points()[k], { owner: foe[2].team, bar: foe[2].team ? -1 : 1 });
      t.bank()[foe[2].team] = rebuyOf(foe[2].type) + 5;
      for (let k = 0; k < 5 * TICK_HZ; k++) {
        room.tick();
      }
      expect(t.bought()[foe[2].team]).toBe(1);
      expect(t.bank()[foe[2].team]).toBeLessThan(rebuyOf(foe[2].type));
      expect(t.drops()[0]).toMatchObject({ n: foe[2].n, at: t.points()[k].at });
    },
  );
});

describe('the requisition’s forces', () => {
  /** A room with the room's full 32, the hero's force `mine`, the enemy's from seed `seed`. */
  const deployed = (mine: Force, seed: number) => {
    const room = new Room({ map: 'highline', bots: 32, maxPlayers: 32, botSkill: 4 });
    join(room, 'hero');
    const t = createTactics(room, 'highline', seed);
    const tick = room.tick.bind(room);
    room.tick = () => {
      tick();
      t.after();
    };
    t.setup(room.players().find(p => !p.bot)!.info.id, mine);
    return { room, t };
  };

  it.each([
    ['four Scouts', [1, 1, 1, 1]],
    ['one Heavy', [2]],
    ['Assault, Heavy, Assault', [0, 2, 0]],
  ])('runs a few hundred ticks with %s against the enemy’s pick, no error', (_, mine) => {
    const { room, t } = deployed(mine, 3);
    const foes = enemyForce(3);
    const side = (team: number) => t.squads().filter(s => s.team === team);
    expect(side(t.team()).map(s => s.type)).toEqual(mine);
    expect(side(1 - t.team()).map(s => s.type)).toEqual(foes);
    // Each side's bank starts at what its requisition left unspent.
    expect(t.bank()[t.team()]).toBe(BUDGET - costOfForce(mine));
    expect(t.bank()[1 - t.team()]).toBe(BUDGET - costOfForce(foes));
    for (let k = 0; k < 400; k++) {
      room.tick();
    }
    // The fighters in no squad stay benched: down, and out of the count.
    const benched = room.players().filter(p => t.benched(p.info.id));
    const fielded = t.squads().reduce((n, s) => n + s.ids.length, 0);
    expect(benched.length).toBe(32 - fielded);
    expect(benched.every(p => !t.alive(p.info.id))).toBe(true);
    expect(t.sides()[t.team()]).toBeGreaterThan(0);
  });

  it('gives the enemy the same force for a seed, whatever the hero picks', () => {
    const foes = (mine: Force) => {
      const { t } = deployed(mine, 5);
      return t
        .squads()
        .filter(s => s.team !== t.team())
        .map(s => s.type);
    };
    expect(foes([0])).toEqual(enemyForce(5));
    expect(foes([1, 1, 1, 1])).toEqual(enemyForce(5));
  });
});
