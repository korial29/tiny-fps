import { describe, expect, it } from 'vitest';
import { act, ambush, caves } from '../../../../test/caves';
import { input } from '../../../../test/room';
import { GUARD } from '../../caves/data';
import { ATTACK, since } from '../../halberd';
import { ATTACKS } from '../../halberd/data';
import { ROLE } from '../../kit';
import type { Lair, Zone } from '../../caves/types';
import { isGuard } from '../../survival/crawler/kits';
import { enter } from '../../room/caves/body';
import { KEY } from '../../types';
import type { PlayerState } from '../../types';
import { pick } from './index';
import { APART, THRUSTS } from './data';

const { BACK, DASH, LEFT, RIGHT } = KEY;
/** A man in the open and `n` guards about him, 8 m off; `play` gives his keys each tick, looking at the nearest. */
const fight = (
  n: number,
  seconds: number,
  play: (man: PlayerState, guards: PlayerState[], k: number) => number,
) => {
  const lairs = Array.from({ length: n }, (_, i): Lair => {
    const a = (i * 2 * Math.PI) / 3;
    return { at: [8 * Math.sin(a), 1, 38 - 8 * Math.cos(a)], yaw: 0, on: 'floor' };
  });
  const all: Zone = { min: [-50, 0, -50], max: [50, 5, 50] };
  const raid = ambush({ on: all, kind: 'guard', count: n, lairs });
  const { room, man } = caves({ ambushes: [raid] }, ROLE.MARINE);
  const put = () => Object.assign(man.state, { x: 0, y: 1, z: 38, vx: 0, vy: 0, vz: 0 });
  put();
  act(room, man);
  const guards = room.players().flatMap(p => (isGuard(p.info) ? [p.state] : []));
  expect(guards).toHaveLength(n);
  const strikes: { k: number; cut: number; by: number }[] = [];
  const blows: { k: number; cut: number; took: number }[] = [];
  let seq = 1000;
  for (let k = 0; k < seconds * 60; k++) {
    man.state.hp = 8;
    man.state.armor = 0;
    // Back in the middle with his guards round him, before he reaches the edge.
    if (Math.hypot(man.state.x, man.state.z - 38) > 6 && guards.every(g => !g.swing)) {
      const [x, z] = [man.state.x, man.state.z - 38];
      put();
      guards.forEach(g => Object.assign(g, { x: g.x - x, z: g.z - z }));
    }
    const near = [...guards].sort(
      (a, b) =>
        Math.hypot(a.x - man.state.x, a.z - man.state.z) -
        Math.hypot(b.x - man.state.x, b.z - man.state.z),
    )[0];
    const yaw = Math.atan2(-(near.x - man.state.x), -(near.z - man.state.z));
    seq = (seq + 1) & 0xffff;
    room.receive(man.conn, input(seq, play(man.state, guards, k), yaw));
    room.tick();
    for (const g of guards) {
      if (g.swing && since(g) === ATTACKS[g.cut!].strike) {
        strikes.push({ k, cut: g.cut!, by: g.id });
        if (man.state.hp < 8) {
          blows.push({ k, cut: g.cut!, took: 8 - man.state.hp });
        }
      }
    }
  }
  return { strikes, blows, guards };
};

/** A man who moves out of an attack `late` ticks after its start, with `more` keys on the first: aside of a thrust, back from a swing. */
const dodger =
  (late: number, more = 0) =>
  (_: PlayerState, guards: PlayerState[], k: number) => {
    const on = guards.find(g => g.swing && since(g) >= late && since(g) <= ATTACKS[g.cut!].strike);
    if (!on) {
      return 0;
    }
    const way = on.cut === ATTACK.SWING ? BACK : (k - since(on)) % 480 < 240 ? LEFT : RIGHT;
    return since(on) === late ? way | more : way;
  };

describe('a guard with his halberd', () => {
  it('thrusts at the end of his reach, swings at who is near or beside him', () => {
    expect(pick(3.1, 0)).toBe(ATTACK.THRUST);
    expect(pick(2, 0)).toBe(ATTACK.SWING);
    expect(pick(2.8, 0.6)).toBe(ATTACK.SWING);
    expect(pick(3.1, 0.6)).toBeUndefined();
    expect(pick(THRUSTS.far + 0.1, 0)).toBeUndefined();
  });

  it('comes to a man who stands still and hits him, again and again, with a pause between', () => {
    const { strikes, blows } = fight(1, 20, () => 0);
    expect(blows.length).toBeGreaterThan(6);
    expect(blows.length).toBe(strikes.length);
    expect(strikes[0].cut).toBe(ATTACK.THRUST);
    for (let i = 1; i < strikes.length; i++) {
      // From one strike to the next: the end of the first, 40 ticks of rest at least, a wind-up.
      expect(strikes[i].k - strikes[i - 1].k).toBeGreaterThanOrEqual(27 + 40 + 33);
    }
  });

  it.each([
    ['at a run 0.25 s', 15, 0, false],
    ['with a dash 0.4 s', 25, DASH, false],
    ['aside of the thrust at a run 0.3 s', 18, 0, true],
  ] as const)('misses a man who gets out, %s after its start', (_, late, more, thrusts) => {
    const { strikes, blows: all } = fight(1, 60, dodger(late, more));
    const blows = all.filter(b => !thrusts || b.cut === ATTACK.THRUST);
    expect(strikes.length).toBeGreaterThan(12);
    expect(new Set(strikes.map(s => s.cut)).size).toBe(2);
    expect(blows).toEqual([]);
  });

  it('hits one who moves too late', () => {
    expect(fight(1, 30, dodger(31)).blows.length).toBeGreaterThan(5);
  });

  it('never strikes together with his mates', () => {
    const { strikes, blows } = fight(3, 40, () => 0);
    expect(new Set(strikes.map(s => s.by)).size).toBe(3);
    expect(blows.length).toBeGreaterThan(10);
    for (let i = 1; i < strikes.length; i++) {
      expect(strikes[i].k - strikes[i - 1].k).toBeGreaterThanOrEqual(APART - 6);
    }
  });

  it(`goes down with his ${GUARD.hp.marine} hp, the halberd out of his hands`, () => {
    const { room } = caves({}, ROLE.MARINE);
    const g = enter(room, 'guard', { at: [0, 1, -8], yaw: 0, on: 'floor' }, 0)!;
    room.harm(g, GUARD.hp.marine);
    expect(g.state.down).toBeGreaterThan(0);
    expect(g.state).toMatchObject({ blade: false, wield: false });
  });
});
