// The shortest way of a bot under a commander's order (the user, 2026-12-22).
import { beforeAll, describe, expect, it } from 'vitest';
import { loadGenerators } from '../gen/load';
import { navOf, path } from '../nav';
import type { Step, Vec3 } from '../nav';
import { Room } from '../room';
import { tacticsDef } from '../tactics/match';
import { pointsOf } from '../tactics/points';
import { EV } from '../types';
import { build } from '../world';
import { join } from '../../../test/bot';
import { flat } from './geometry';
import { ahead, quick, toward } from './short';

/** Metres along a way from `a`. */
const length = (a: Vec3, steps: readonly Step[]): number => {
  let from = a;
  let sum = 0;
  for (const { to } of steps) {
    sum += flat(from[0], from[2], to[0], to[2]);
    from = to;
  }
  return sum;
};

beforeAll(loadGenerators);

/** The maps as a match has them, and a generated variant of each. */
const MAPS: [string, number | undefined][] = [
  ['highline', undefined],
  ['tranquility', undefined],
  ['landfall', undefined],
  ['highline', 1],
  ['tranquility', 1],
  ['landfall', 1],
];

describe.each(MAPS)('the shortest way on %s, seed %s', (map, seed) => {
  it('is no longer than the ordinary way between the bases and the control points', () => {
    const { def } = tacticsDef(map, seed);
    const w = build(def);
    const nav = navOf(w);
    const spots: Vec3[] = [...def.teams.map(t => t.base), ...pointsOf(map, w).map(p => p.at)];
    let [now, short] = [0, 0];
    for (const a of spots) {
      for (const b of spots) {
        if (a !== b) {
          const way = path(nav, w, a, b, -1, true);
          expect(flat(way.at(-1)!.to[0], way.at(-1)!.to[2], b[0], b[2])).toBeLessThan(1);
          now += length(a, path(nav, w, a, b));
          short += length(a, way);
        }
      }
    }
    expect(short).toBeLessThanOrEqual(now * 1.001);
  });

  it('takes an ordered bot from base to base, both ways, without a fall', () => {
    const { def } = tacticsDef(map, seed);
    const bases = def.teams.map(t => t.base);
    for (const [from, to] of [bases, [...bases].reverse()]) {
      const room = new Room({ map, bots: 2, ...(seed === undefined ? {} : { seed }) }, def);
      join(room, 'me');
      const bot = room.players().find(p => p.bot)!;
      const s = bot.state;
      Object.assign(s, { x: from[0], y: from[1], z: from[2], vx: 0, vy: 0, vz: 0 });
      room.orders.set(bot.info.id, { to });
      let left = 45 * 60;
      while (left-- > 0 && flat(s.x, s.z, to[0], to[2]) > 3) {
        room.tick();
        expect(s.ev & EV.RESPAWN).toBe(0);
      }
      expect(left).toBeGreaterThan(0);
    }
  }, 30_000);
});

describe('the shortest way', () => {
  const w = build(tacticsDef('highline').def);
  const [a, b] = w.def.teams.map(t => t.base);

  it('takes a link whoever fell off it, which the ordinary way goes round', () => {
    const nav = navOf(w);
    const first = path(nav, w, a, b, -1, true);
    const used = [...new Set(first.flatMap(s => s.edge ?? []))];
    expect(used.length).toBeGreaterThan(0);
    used.forEach(e => (e.fails = 20));
    try {
      expect(path(nav, w, a, b, -1, true)).toEqual(first);
      expect(path(nav, w, a, b).some(s => s.edge && used.includes(s.edge))).toBe(false);
    } finally {
      used.forEach(e => delete e.fails);
    }
    expect(quick(used[0])).toBeGreaterThan(0);
  });

  it('crosses a portal on the straight line to the goal, or at its end nearest it', () => {
    expect(toward([5, 0], [5, 10], 0, 0, 10, 10)).toEqual([5, 5]);
    expect(toward([5, 0], [5, 3], 0, 0, 10, 10)).toEqual([5, 3]);
    expect(toward([0, 5], [10, 5], 2, 0, 2, 20)).toEqual([2, 5]);
  });

  it('never cuts past a jump or its run-up', () => {
    const nav = navOf(w);
    const way = path(nav, w, a, b, -1, true);
    let from = a;
    way.forEach((s, k) => {
      const far = ahead(nav, w, from, way, k);
      expect(way.slice(k, far + 1).some(q => q.leg) && far > k).toBe(false);
      expect(far > k && !!way[far + 1]?.leg).toBe(false);
      from = s.to;
    });
  });
});
