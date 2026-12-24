// The vehicles in a real match on an open map: bought or won, crewed, ordered, seen, destroyed.
import { describe, expect, it } from 'vitest';
import { join, snap } from '../../../../test/bot';
import type { Peer } from '../../../../test/bot';
import { TICK_HZ } from '../../constants/core';
import { decodeTactics } from '../../protocol/tactics';
import { MSG_TACTICS } from '../../protocol/constants';
import { vacant } from '../../rover/vacant';
import { MODE, NOBODY } from '../../types';
import type { Every } from '../../types';
import { ALL, DROP_DELAY, TRAIN_TIME } from '../data';
import { createMatch } from '../match';
import { BODIES, CLEAR_WAIT, COMES_IN, JEEP, LAST, PLANE_FOG, SLOTS } from './data';
import { indexOf, isCrew } from './fleet';

const every: Every = () => () => {};

/** A match with both seats human, so that nothing moves unless the test says so; red's hero joined. */
const start = (red: number[] = [], blue: number[] = [], seed = 5) => {
  const m = createMatch({ map: 'highline', seed, open: 1 }, every);
  const peer = join(m.room, 'hero');
  m.start();
  const hero = m.human()!;
  m.tactics.setupSeats([
    { kind: 'human', hero: hero.info.id, force: [0], vehicles: red },
    { kind: 'human', force: [0], vehicles: blue },
  ]);
  m.go();
  const tick = (n: number, each?: () => void) => {
    for (let k = 0; k < n; k++) {
      each?.();
      m.room.tick();
    }
  };
  const t = m.tactics;
  const f = t.fleet!;
  /** `team`'s plane on its pad, its last chance given. */
  const fly = (team: number) => {
    f.grant(team);
    tick(COMES_IN * TICK_HZ + 1);
    return f.list()[team * SLOTS + LAST];
  };
  return {
    m,
    t,
    f,
    tick,
    fly,
    peer,
    hero,
    room: m.room,
    of: (team: number, slot = 0) => f.list()[team * SLOTS + slot],
  };
};
const frameIn = (p: Peer) =>
  decodeTactics(p.bins.filter(b => new Uint8Array(b)[0] === MSG_TACTICS).at(-1)!)!;
const lastSnap = (p: Peer) =>
  snap({ ...p, bins: p.bins.filter(b => new Uint8Array(b)[0] !== MSG_TACTICS) });

describe('a map without motor pools', () => {
  it('has no vehicle, no crew, no slot', () => {
    const own = createMatch({ map: 'highline', seed: 5 }, every);
    join(own.room, 'hero');
    expect(own.tactics.fleet).toBeUndefined();
    expect(own.room.slots).toBe(false);
    expect(own.room.players()).toHaveLength(ALL);
    expect(own.tactics.shops().every(s => !s.vehicles)).toBe(true);
    expect(own.tactics.buyVehicle(0, JEEP)).toBe(false);
  });
});

describe('the vehicles of the start', () => {
  it('stand on their spots from the start, crews seated, paid from the budget', () => {
    const { t, f, room, of, tick } = start([JEEP, JEEP], []);
    expect(room.players()).toHaveLength(BODIES);
    expect(t.bank()[0]).toBeCloseTo(300 - 80 - 50 - 50);
    const [jeep, other] = [of(0, 0), of(0, 1)];
    expect([jeep.index, other.index]).toEqual([indexOf(0, 0, JEEP), indexOf(0, 1, JEEP)]);
    expect(room.rovers.map(vacant).filter(v => !v)).toHaveLength(2);
    const [car, next] = [f.rover(jeep), f.rover(other)];
    expect([car.driver, car.rider]).toEqual(jeep.crew);
    expect(next.driver).toBe(other.crew[0]);
    const crews = [...jeep.crew, ...other.crew];
    expect([crews.every(isCrew), new Set(crews).size]).toEqual([true, 4]);
    const at = [car.x, car.z, next.x, next.z];
    tick(120);
    // They wait there for an order.
    [car.x, car.z, next.x, next.z].forEach((v, k) => expect(v).toBeCloseTo(at[k], 0));
  });

  it('keep the spare crews out of the match: none steps, counts, or goes to a page', () => {
    const { t, room, of, tick, peer } = start([JEEP], []);
    const spare = room.players().filter(p => isCrew(p.info.id) && !of(0).crew.includes(p.info.id));
    const at = spare.map(p => [p.state.x, p.state.y, p.state.z]);
    tick(60);
    expect(spare.map(p => [p.state.x, p.state.y, p.state.z])).toEqual(at);
    const ids = lastSnap(peer).players.map(p => p.id);
    expect(ids.filter(isCrew)).toEqual(of(0).crew);
    // The crews are no fighter up, and in no squad.
    expect(t.sides()).toEqual([4, 4]);
    expect(
      t
        .squads()
        .flatMap(s => s.ids)
        .some(isCrew),
    ).toBe(false);
  });
});

describe('a vehicle bought during the match', () => {
  it('arrives DROP_DELAY seconds on, and shifts no other’s place', () => {
    const { t, f, of, tick, room } = start([JEEP], [JEEP]);
    const before = room.rovers.map(vacant);
    expect(t.buyVehicle(0, JEEP)).toBe(true);
    const jeep = of(0, 1);
    tick(DROP_DELAY * TICK_HZ - 5);
    expect(room.rovers.map(vacant)).toEqual(before);
    tick(10);
    expect(jeep.state).toBe('up');
    expect(room.rovers.map(vacant)).toEqual(before.map((v, k) => v && k !== jeep.index));
    expect(f.rover(jeep).driver).toBe(jeep.crew[0]);
  });

  it('is refused past two a side, or past the bank', () => {
    const { t, f, of, tick } = start([JEEP], []);
    expect(t.buyVehicle(0, 5)).toBe(false);
    expect(t.buyVehicle(0, JEEP)).toBe(true);
    expect(f.priceOf(0, JEEP)).toBe(Infinity);
    // Loaded first, then on its way (loading.test.ts).
    tick(TRAIN_TIME * TICK_HZ);
    expect(of(0, 1).state).toBe('due');
    expect(t.buyVehicle(0, JEEP)).toBe(false);
    const poor = start();
    (poor.t.bank() as number[])[0] = 49;
    expect(poor.t.buyVehicle(0, JEEP)).toBe(false);
  });

  it('never comes down on a person: beside him, or once he has moved', () => {
    const { t, of, tick, hero, m } = start([JEEP], []);
    t.buyVehicle(0, JEEP);
    const v = of(0, 1);
    const [x, y, z] = m.def.rovers![v.index];
    t.possess(true, 0);
    const stay = () => Object.assign(hero.state, { x, y, z, vx: 0, vy: 0, vz: 0 });
    tick((DROP_DELAY + CLEAR_WAIT + 3) * TICK_HZ, stay);
    // The side's other spot is its own jeep's: it waits.
    expect(v.state).toBe('due');
    expect(hero.state.down).toBe(0);
    Object.assign(hero.state, { x: x + 12, z });
    tick(3);
    expect(v.state).toBe('up');
  });
});

describe('a vehicle lost', () => {
  it('takes its crew with it, leaves an empty slot, and is bought again for half', () => {
    const { t, f, of, tick, room } = start([JEEP], []);
    const v = of(0);
    const r = f.rover(v);
    expect(f.priceOf(0, JEEP)).toBe(50);
    room.wreck(r, NOBODY, 1);
    tick(1);
    expect(v.state).toBe('lost');
    expect(v.crew.every(id => !t.alive(id))).toBe(true);
    expect(f.priceOf(0, JEEP)).toBe(25);
    tick(310);
    expect(vacant(r)).toBe(true);
    expect(v.crew.every(id => t.benched(id))).toBe(true);
    expect(t.buyVehicle(0, JEEP)).toBe(true);
    tick(DROP_DELAY * TICK_HZ + 5);
    expect([of(0).state, r.hp]).toEqual(['up', 10]);
    expect(v.crew.every(id => !!t.alive(id))).toBe(true);
    expect([f.bought()[0], f.lost()[0]]).toEqual([2, 1]);
  });

  it('keeps its side in the match while it lives, and ends it when it goes', () => {
    const { t, f, of, tick, room } = start([JEEP], []);
    // Nothing to buy a squad with.
    const broke = () => (t.bank()[0] = 0);
    const kill = () => {
      for (const p of room.players()) {
        if (p.info.team === 0 && !isCrew(p.info.id)) {
          p.state.hp = 0;
          p.state.down = 60;
        }
      }
    };
    broke();
    tick(5, kill);
    expect([t.sides()[0], t.result()]).toEqual([0, undefined]);
    room.wreck(f.rover(of(0)), NOBODY, 1);
    tick(5, broke);
    expect(t.result()).toMatchObject({ winner: 1, reason: 'wipe' });
    expect(t.result()!.vehicles![0]).toEqual({ bought: 1, lost: 1, kills: 0 });
  });
});

describe('a vehicle’s orders', () => {
  it('are taken from its own seat, once it is there, for what it can do', () => {
    const { t, m, of, fly } = start([JEEP], [JEEP]);
    fly(0);
    const at = t.points()[1].at;
    expect(t.vehicleOrder(0, 0, { kind: 'move', at })).toBe(true);
    expect(t.vehicleOrder(0, 0, { kind: 'patrol', at })).toBe(false);
    expect(t.vehicleOrder(0, LAST, { kind: 'patrol', at })).toBe(true);
    expect(t.vehicleOrder(1, 1, { kind: 'hold' })).toBe(false);
    // Its own side's, and an enemy in the fog.
    expect(t.vehicleOrder(0, 0, { kind: 'attack', foe: of(0, LAST).crew[0] })).toBe(false);
    expect(t.vehicleOrder(0, 0, { kind: 'attack', foe: of(1).crew[0] })).toBe(false);
    expect(of(0, 0).command.kind).toBe('move');
    // Over the wire: the sender's seat's alone.
    m.hook.text(
      m.human()!.info.id,
      JSON.stringify({ t: 'vehicle', slots: [0, LAST], kind: 'stop' }),
    );
    const kinds = [of(0), of(0, LAST), of(1)].map(v => v.command.kind);
    expect(kinds).toEqual(['stop', 'stop', 'hold']);
  });

  it('take a jeep to a point and back, its crew aboard, capturing nothing', () => {
    const { t, f, of, tick } = start([JEEP], []);
    const v = of(0);
    const r = f.rover(v);
    const p = t.points()[1];
    t.vehicleOrder(0, 0, { kind: 'move', at: p.at });
    tick(16 * TICK_HZ);
    expect(Math.hypot(r.x - p.at[0], r.z - p.at[2])).toBeLessThan(14);
    // Put in the middle of the ring: a seated crew takes nothing.
    Object.assign(r, { x: p.at[0], y: p.at[1] + 1.4, z: p.at[2] });
    tick(60);
    expect([p.bar, p.owner]).toEqual([0, -1]);
    t.vehicleOrder(0, 0, { kind: 'retreat' });
    expect(v.crew.every(id => t.alive(id)?.mode === MODE.RIDE)).toBe(true);
  });

  it('fly one side’s plane lower than the other’s, which side drawn with the match', () => {
    const lower = [5, 6].map(seed => {
      const { f, t, tick, fly } = start([], [], seed);
      const both = [0, 1].map(team => f.rover(fly(team)));
      both.forEach((r, team) => {
        t.vehicleOrder(team, LAST, { kind: 'patrol', at: [r.x, 0, r.z] });
      });
      tick(9 * TICK_HZ, () => both.forEach(r => (r.hp = 10)));
      return both[0].y < both[1].y ? 0 : 1;
    });
    expect(new Set(lower).size).toBe(2);
  });

  it('send a plane round its foe, its lasers on him, and home to its pad', () => {
    const { t, f, of, tick, fly, room } = start([], [JEEP]);
    const r = f.rover(fly(0));
    const foe = f.rover(of(1));
    // Neither takes any harm, so that the attack lasts.
    let shots = 0;
    const shoot = room.shoot.bind(room);
    room.shoot = (p, view, b) => {
      shots += +(p.info.id === r.driver);
      shoot(p, view, b);
    };
    const keep = () => (foe.hp = r.hp = 10);
    t.vehicleOrder(0, LAST, { kind: 'move', at: [foe.x, 12, foe.z] });
    tick(12 * TICK_HZ, keep);
    expect(t.vehicleOrder(0, LAST, { kind: 'attack', foe: of(1).crew[0] })).toBe(true);
    shots = 0;
    tick(10 * TICK_HZ, keep);
    expect(shots).toBeGreaterThan(5);
    expect(Math.hypot(r.x - foe.x, r.z - foe.z)).toBeLessThan(45);
    t.vehicleOrder(0, LAST, { kind: 'retreat' });
    tick(20 * TICK_HZ, keep);
    expect(r.steer).toBeLessThan(0);
  });
});

describe('the fog', () => {
  it('hides an enemy vehicle from the pages: an empty slot, no crew, no entry', () => {
    const { t, f, of, tick, peer } = start([], [JEEP]);
    tick(60);
    expect(of(1).crew.some(id => t.sees(0, id))).toBe(false);
    const s = lastSnap(peer);
    expect(s.rovers!.every(vacant)).toBe(true);
    expect(s.players.some(p => isCrew(p.id))).toBe(false);
    expect(frameIn(peer).vehicles).toBeUndefined();
    // Driven beside a squad of ours, it is there, its orders its own.
    const me = t.alive(t.squads()[0].ids[1])!;
    const r = f.rover(of(1));
    t.vehicleOrder(1, 0, { kind: 'stop' });
    Object.assign(r, { x: me.x + 6, z: me.z - 14 });
    tick(TICK_HZ);
    expect(lastSnap(peer).rovers!.map(vacant)).toEqual([
      true,
      true,
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
    const [seen] = frameIn(peer).vehicles!;
    expect(seen).toMatchObject({
      team: 1,
      slot: 0,
      kind: JEEP,
      state: 'up',
      driver: of(1).crew[0],
    });
    expect(seen.order).toBeUndefined();
  });

  it('is lifted by a plane farther than by a fighter', () => {
    const { t, f, tick, fly } = start();
    const r = f.rover(fly(0));
    const foe = t.alive(t.squads().find(s => s.team === 1)!.ids[0])!;
    // Its pad is far from him.
    expect(t.sees(0, foe.id)).toBe(false);
    const over = () =>
      Object.assign(r, { x: foe.x + PLANE_FOG - 6, y: 35, z: foe.z, vx: 0, vz: 0 });
    tick(30, over);
    expect(t.sees(0, foe.id)).toBe(true);
  });
});

describe('the hero', () => {
  it('takes no seat, and no crew member is his heir', () => {
    const { t, f, of, tick, hero, room } = start([JEEP], []);
    const r = f.rover(of(0));
    Object.assign(hero.state, { x: r.x + 2, y: r.y, z: r.z });
    room.enter(hero);
    expect(hero.state.mode).not.toBe(MODE.RIDE);
    for (const id of t.squads()[0].ids) {
      room.harm(
        room.players().find(p => p.info.id === id)!,
        Infinity,
      );
    }
    tick(4 * TICK_HZ);
    expect(t.heroStatus(0)).toBe('none');
    expect(of(0).crew).not.toContain(hero.info.id);
  });

  it('leaves the crews in their seats, whatever the room does to them', () => {
    const { f, of, tick, room } = start([JEEP], []);
    const p = room.players().find(q => q.info.id === of(0).crew[1])!;
    room.unseat(p);
    tick(2);
    expect(f.rover(of(0)).rider).toBe(p.info.id);
  });
});

describe('a new match on the page', () => {
  it('starts with its own vehicles, none left over', () => {
    const { t, f, of, tick, room, fly } = start([JEEP], []);
    t.buyVehicle(0, JEEP);
    fly(0);
    t.setupSeats([
      { kind: 'human', force: [0] },
      { kind: 'human', force: [0], vehicles: [JEEP] },
    ]);
    tick(5);
    expect(t.chances()).toEqual([]);
    expect(f.list().map(v => v.state)).toEqual(['none', 'none', 'none', 'up', 'none', 'none']);
    expect(room.rovers.filter(r => !vacant(r))).toEqual([f.rover(of(1))]);
  });
});
