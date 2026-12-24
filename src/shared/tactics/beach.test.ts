// The tactics on Landfall's generated variants (lot 5, 2026-12-20): a mounted match on a beach
// seed and a forest seed with their buildings, and a forest seed without, lands both sides and
// sends their squads for the points, red's by the player's orders, blue's by its commander's;
// nobody swims out to sea on the way (an inlet is waded), nobody is left standing in the trees.
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import type { Every } from '../types';
import { join } from '../../../test/bot';
import { siteIn } from './buildings/site/brushes';
import { createMatch } from './match';

const every: Every = () => () => {};
/** Feet this far under the water's surface swim (WorldDef.water; an inlet's wading is shallower). */
const DEEP = 1;

describe.each([
  [1, true],
  [7, true],
  // Bare since the main session's fairness on nav times (2026-12-20) gave seed 2 its buildings,
  // and seed 4 its A and B.
  [5, false],
])('a tactics match on Landfall (seed %s)', (mapSeed, sited) => {
  it('drops both sides and sends their squads to the points, nobody out at sea', () => {
    const m = createMatch({ ...FULL, map: 'landfall', seed: 5, mapSeed }, every);
    expect(!!siteIn(m.def)).toBe(sited);
    expect(m.room.world.def).toBe(m.def);
    join(m.room, 'hero');
    m.seat();
    m.start();
    m.tactics.setup(m.human()!.info.id);
    m.go();
    const points = m.tactics.points();
    const mine = m.tactics.squads().filter(s => s.team === 0);
    mine.forEach((sq, k) => m.tactics.move(sq, points[k % points.length].at));
    const at = (id: number) => m.room.players().find(p => p.info.id === id)!.state;
    const from = new Map(
      m.tactics
        .squads()
        .flatMap(s => s.ids)
        .map(id => [id, [at(id).x, at(id).z]] as const),
    );
    // Red's squads' nearest to their points over the run: one that takes its point goes on to the
    // fight past it.
    const near = (
      sq: (typeof mine)[number],
      p: number[],
      where: (id: number) => readonly number[],
    ) => Math.min(...sq.ids.map(id => Math.hypot(where(id)[0] - p[0], where(id)[1] - p[2])));
    const best = mine.map(() => Infinity);
    // The farthest each fighter got from where he landed: a side wiped out ends the match at once
    // (2026-12-21), and the squads stand where they fell after it.
    const far = new Map([...from.keys()].map(id => [id, 0]));
    let deep = 0;
    for (let k = 0; k < 30 * TICK_HZ; k++) {
      m.room.tick();
      for (const p of m.room.players()) {
        const o = from.get(p.info.id);
        if (o) {
          far.set(
            p.info.id,
            Math.max(far.get(p.info.id)!, Math.hypot(p.state.x - o[0], p.state.z - o[1])),
          );
        }
      }
      deep += m.room.players().filter(p => p.state.y < m.def.water! - DEEP).length;
      mine.forEach((sq, j) => {
        const p = points[j % points.length].at;
        best[j] = Math.min(
          best[j],
          near(sq, p, id => [at(id).x, at(id).z]),
        );
      });
    }
    expect(deep, 'fighter-ticks swimming').toBe(0);
    for (const team of [0, 1]) {
      // Those who landed, their squads lost since or not.
      const ids = m.room
        .players()
        .flatMap(p => (p.info.team === team && from.has(p.info.id) ? [p.info.id] : []));
      const moved = ids.filter(id => far.get(id)! > 10);
      expect(moved.length, `team ${team}'s fighters on the move`).toBeGreaterThan(0.8 * ids.length);
    }
    // Red's squads well on their way to the points they were sent to (blue's meet them on it).
    mine.forEach((sq, k) => {
      const p = points[k % points.length].at;
      const was = near(sq, p, id => from.get(id) ?? [Infinity, Infinity]);
      const now = best[k];
      expect(now < 12 || was - now > 30, `red squad ${k}: ${was} m to ${now} m`).toBe(true);
    });
    m.destroy();
  }, 60_000);
});
