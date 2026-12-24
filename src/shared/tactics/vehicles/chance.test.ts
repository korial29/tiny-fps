// The last chance: both halves of its rule at once, once a match, beside two jeeps, never bought,
// never a missile, a free squad with it, and told to both sides.
import { describe, expect, it } from 'vitest';
import { join } from '../../../../test/bot';
import type { Peer } from '../../../../test/bot';
import { TICK_HZ } from '../../constants/core';
import { MSG_TACTICS } from '../../protocol/constants';
import { decodeTactics } from '../../protocol/tactics';
import { NOBODY } from '../../types';
import type { Every } from '../../types';
import { DROP_DELAY, TRAIN_TIME } from '../data';
import { createMatch } from '../match';
import { neediest } from '../reinforce';
import { cornered } from './chance';
import { COMES_IN, FREE_MEN, JEEP, LAST, LEFT, PLANE, RAISED, SLOTS } from './data';

const every: Every = () => () => {};

/** Two human seats, two Assault squads each: nothing moves unless told; red's commander at `peer`. */
const start = (red: number[] = [], force: number[] = [0, 0]) => {
  const m = createMatch({ map: 'highline', seed: 5, open: 1 }, every);
  const peer = join(m.room, 'hero');
  m.start();
  const t = m.tactics;
  t.setupSeats([
    { kind: 'human', hero: m.human()!.info.id, force, vehicles: red },
    { kind: 'human', force: [0, 0] },
  ]);
  m.go();
  /** Every point held by `owner`, kept so. */
  const hold = (owner: number) => {
    for (const p of t.points()) {
      p.owner = owner;
      p.bar = owner === 0 ? 1 : -1;
    }
  };
  const tick = (n: number, each?: () => void) => {
    for (let k = 0; k < n; k++) {
      each?.();
      m.room.tick();
    }
  };
  /** `n` of `team`'s fighters down, from the last. */
  const fell = (team: number, n: number) => {
    const ids = t.squads().flatMap(s => (s.team === team ? s.ids : []));
    for (const id of ids.filter(i => t.alive(i)).slice(-n)) {
      m.room.harm(
        m.room.players().find(p => p.info.id === id)!,
        Infinity,
      );
    }
  };
  // Everyone counted once: the most the side has had.
  tick(1);
  return {
    m,
    t,
    f: t.fleet!,
    tick,
    hold,
    fell,
    peer,
    plane: (k: number) => t.fleet!.list()[k * SLOTS + LAST],
  };
};
const frameIn = (p: Peer) =>
  decodeTactics(p.bins.filter(b => new Uint8Array(b)[0] === MSG_TACTICS).at(-1)!)!;

describe('the last chance’s rule', () => {
  const held = (...owners: number[]) => owners.map(owner => ({ owner }));

  it('asks for the majority of the points the enemy’s and half the troops lost', () => {
    expect(LEFT).toBe(0.5);
    const due = (points: { owner: number }[], left: number) => cornered(points, 0, left, 8);
    expect(due(held(1, 1, 1), 4)).toBe(true);
    expect(due(held(1, 1, 1), 5)).toBe(false);
    expect(due(held(1, 1, -1), 4)).toBe(true);
    expect(due(held(1, 0, 1), 4)).toBe(true);
    expect(due(held(1, 0, 1), 5)).toBe(false);
    expect(due(held(1, 0, -1), 1)).toBe(false);
    expect(due(held(1, -1, -1), 1)).toBe(false);
    // Half is no majority.
    expect(due(held(1, 1, 0, 0), 1)).toBe(false);
    expect(due(held(0, 0, 0), 1)).toBe(false);
    expect(due([], 1)).toBe(false);
  });

  it('is measured against the most it has had, and waits for RAISED of them', () => {
    expect(RAISED).toBe(8);
    const taken = held(1, 1, 1);
    expect(cornered(taken, 0, 1, 3)).toBe(false);
    expect(cornered(taken, 0, 0, RAISED - 1)).toBe(false);
    expect(cornered(taken, 0, 5, 11)).toBe(true);
    expect(cornered(taken, 0, 6, 11)).toBe(false);
  });
});

describe('the last chance’s plane', () => {
  it('comes by itself once both hold, for free, and not before', () => {
    const { t, tick, hold, fell, plane } = start();
    hold(1);
    tick(5);
    expect(plane(0).state).toBe('none');
    hold(-1);
    fell(0, 4);
    // One point of three is no majority.
    t.points()[0].owner = 1;
    tick(5);
    expect(plane(0).state).toBe('none');
    const bank = t.bank()[0];
    // Two are, the third his.
    hold(1);
    Object.assign(t.points()[0], { owner: 0, bar: 1 });
    tick(1);
    expect([plane(0).state, plane(1).state]).toEqual(['due', 'none']);
    tick(COMES_IN * TICK_HZ + 1);
    expect(plane(0)).toMatchObject({ state: 'up', kind: PLANE, command: { kind: 'patrol' } });
    expect(t.bank()[0]).toBeGreaterThanOrEqual(bank);
    expect(t.fleet!.bought()).toEqual([0, 0]);
  });

  it('counts the fighters on their way in a drop', () => {
    const { t, tick, hold, fell, plane } = start();
    fell(0, 4);
    tick(1);
    (t.bank() as number[])[0] = 500;
    expect(t.recruit(0, 0)).toBe(true);
    tick(TRAIN_TIME * TICK_HZ);
    hold(1);
    tick(5);
    expect(plane(0).state).toBe('none');
  });

  it('counts what the side built since its start, not what it started with', () => {
    const { t, tick, hold, fell, plane } = start([], [1]);
    hold(1);
    fell(0, 2);
    tick(5);
    // One left of three: no army to lose yet.
    expect(plane(0).state).toBe('none');
    (t.bank() as number[])[0] = 500;
    for (const kind of [0, 2]) {
      expect(t.recruit(0, kind)).toBe(true);
    }
    tick(DROP_DELAY * TICK_HZ + 1, () => hold(-1));
    hold(1);
    tick(2);
    expect([t.sides()[0], plane(0).state]).toEqual([9, 'none']);
    // Nine at once were its most: four left are under half of them.
    fell(0, 5);
    tick(1);
    expect(plane(0).state).toBe('due');
  });

  it('comes once a match, and beside two jeeps', () => {
    const { f, m, tick, hold, fell, plane } = start([JEEP, JEEP]);
    hold(1);
    fell(0, 4);
    tick(COMES_IN * TICK_HZ + 5);
    expect(f.living().map(v => v.kind)).toEqual([JEEP, JEEP, PLANE]);
    m.room.wreck(f.rover(plane(0)), NOBODY, 1);
    tick((COMES_IN + 2) * TICK_HZ, () => hold(1));
    expect(plane(0).state).toBe('lost');
    expect(f.grant(0)).toBe(false);
  });

  it('is refused to whoever would buy it, before the match and during it', () => {
    const { t, m, plane } = start();
    const id = m.human()!.info.id;
    (t.bank() as number[])[0] = 5000;
    m.hook.text(id, JSON.stringify({ t: 'garage', kind: PLANE }));
    expect([plane(0).state, t.bank()[0], t.buyVehicle(0, PLANE)]).toEqual(['none', 5000, false]);
    m.room.held = true;
    m.hook.text(id, JSON.stringify({ t: 'ready', vehicles: [PLANE] }));
    m.hook.lapse();
    expect(t.garages()[0]).toEqual([JEEP]);
  });

  it('fires its lasers, never a missile, and carries none', () => {
    const { t, f, m, tick, hold, fell, plane } = start();
    hold(1);
    fell(0, 4);
    tick(COMES_IN * TICK_HZ + 5);
    const r = f.rover(plane(0));
    const foe = t.alive(t.squads().find(s => s.team === 1)!.ids[0])!;
    let [missiles, lasers] = [0, 0];
    const shoot = m.room.shoot.bind(m.room);
    const launch = m.room.launch.bind(m.room);
    m.room.launch = (p, v, i) => {
      const n = v.nades;
      launch(p, v, i);
      missiles += +(v.nades !== n);
    };
    m.room.shoot = (p, view, b) => {
      lasers += +(p.info.id === plane(0).crew[0]);
      shoot(p, view, b);
    };
    t.vehicleOrder(0, LAST, { kind: 'patrol', at: [foe.x, foe.y, foe.z] });
    tick(20 * TICK_HZ, () => {
      r.hp = 10;
      foe.hp = 8;
      missiles += r.nades ?? 0;
    });
    expect(lasers).toBeGreaterThan(5);
    expect(missiles).toBe(0);
  });

  it('is told to both sides once it is there, the enemy’s in the fog too', () => {
    const { t, tick, hold, fell, peer, plane } = start();
    hold(0);
    fell(1, 4);
    tick(2 * TICK_HZ);
    expect(plane(1).state).toBe('due');
    expect([t.chances(), frameIn(peer).chances]).toEqual([[], undefined]);
    tick(COMES_IN * TICK_HZ - 90);
    tick(2 * TICK_HZ - 20);
    expect(t.sees(0, plane(1).crew[0])).toBe(false);
    expect(frameIn(peer).chances).toEqual([{ team: 1, squad: { n: 1, type: 0 } }]);
    expect(frameIn(peer).vehicles).toBeUndefined();
  });
});

describe('the last chance’s free squad', () => {
  const squad = (t: ReturnType<typeof start>['t'], n: number) =>
    t.squads().find(s => s.team === 0 && s.n === n)!;

  it('is a new one of the kind lost last in a free slot, flown in for free, once', () => {
    const { t, tick, hold, fell } = start();
    hold(1);
    // Squad 2 wiped, squad 1 whole.
    fell(0, 4);
    const bank = t.bank()[0];
    tick(1);
    const { ids } = squad(t, 1);
    expect(t.drops()).toMatchObject([{ team: 0, n: 1, ids }]);
    tick(DROP_DELAY * TICK_HZ);
    expect([t.up(squad(t, 0)), t.up(squad(t, 1))]).toEqual([4, FREE_MEN]);
    expect(t.squads().filter(s => s.team === 0)).toHaveLength(2);
    expect(t.bank()[0]).toBeGreaterThanOrEqual(bank);
    expect(t.bought()).toEqual([0, 0]);
    hold(1);
    fell(0, 4);
    tick(5);
    expect(t.drops()).toEqual([]);
  });

  it('is of the last kind lost, whatever the first', () => {
    const { t, tick, hold, fell } = start([], [2, 1, 0]);
    fell(0, 4);
    tick(1);
    fell(0, 3);
    hold(1);
    tick(1);
    expect(t.lost().map(l => l.squad.type)).toEqual([0, 1]);
    expect(t.drops()).toMatchObject([{ team: 0, n: 1 }]);
    expect(squad(t, 1)).toMatchObject({ type: 1, wave: 1 });
  });

  it('is the neediest one’s fallen with no slot free, a loading’s counted', () => {
    const { t, m, tick, hold } = start([], [1, 1, 1]);
    (t.bank() as number[])[0] = 500;
    expect(t.recruit(0, 1)).toBe(true);
    const down = [0, 1, 1, 2, 2].map((n, k) => squad(t, n).ids[k ? 1 + (k % 2) : 1]);
    for (const p of m.room.players().filter(q => down.includes(q.info.id))) {
      p.state.down = 60;
    }
    hold(1);
    tick(1);
    const short = [1, 2].map(n => squad(t, n)).find(q => t.up(q) === 1)!;
    expect(t.drops()).toMatchObject([{ team: 0, n: short.n }]);
    expect(t.drops()[0].ids).toHaveLength(2);
    expect(t.squads().filter(q => q.team === 0)).toHaveLength(3);
  });

  it('is the wiped one first, then the one short of the most, then any with a drop coming', () => {
    const s = (up: number, lost: number, coming = false) => ({ up, lost, coming });
    expect(neediest([s(1, 3), s(0, 3), s(2, 2)])).toBe(1);
    expect(neediest([s(3, 1), s(1, 3), s(1, 3)])).toBe(1);
    expect(neediest([s(0, 1, true), s(3, 1), s(4, 0)])).toBe(1);
    expect(neediest([s(0, 1, true), s(4, 0)])).toBe(0);
    expect(neediest([s(4, 0), s(0, 0, true)])).toBeUndefined();
  });
});
