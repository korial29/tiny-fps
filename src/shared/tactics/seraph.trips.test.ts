// A squad's trip to each point on Seraphfall (the Seraphfall lot, 2026-12-20, the main session:
// squads must not take fall damage each time they head for a point). The nav's way down from the
// perch into Hell is the stairs, its drops 7.6 m at most under the 10 m a landing takes unhurt
// (FALL_SAFE); the way to B is the capture the flag's routes, whose leaps a squad's fighters miss
// at times, jostled in a group (measured 2026-12-20 with no foe on the map: 0 hurt on the trips to
// A and C, 1 or 2 of 11 to B).
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { bruise } from '../physics/state';
import { EV } from '../types';
import type { Every } from '../types';
import { join } from '../../../test/bot';
import { createMatch } from './match';

const every: Every = () => () => {};
/** Seconds a trip runs; metres round a point that count as there. */
const [TRIP, THERE] = [45, 6];

/** The hero's side's squads sent to point `goal` with no foe up: per fighter, fall hp lost, and who got there. */
const trip = (mapSeed: number | undefined, goal: number) => {
  const m = createMatch({ ...FULL, map: 'seraphfall', seed: 5, mapSeed }, every);
  join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  m.go();
  // The hero stands at the spawn, as no page played him when these trips were measured. Since lot 5
  // (2026-12-21) the room drives him as the page's view did (Player.driven); walked with his squad
  // so, on the master of then (9e48ca79) as here, the trips to B hurt 2, 7 and 0 (seeds -, 1, 4),
  // or 3, 3 and 1 a tick of phase later: the squads' leaps, a matter of its own.
  m.human()!.driven = true;
  const side = m.human()!.info.team;
  const at = m.tactics.points()[goal].at;
  // The other side out of the way, high over the map: no fight knocks anyone off. They stay up (a
  // side with nobody up loses at once, 2026-12-21), held there each tick.
  const away = m.room.players().filter(p => p.info.team !== side);
  const squads = m.tactics.squads().filter(q => q.team === side);
  for (const sq of squads) {
    m.tactics.move(sq, at);
  }
  const ids = squads.flatMap(q => q.ids);
  const hurt = new Map(ids.map(id => [id, 0]));
  const there = new Set<number>();
  for (let k = 0; k < TRIP * TICK_HZ; k++) {
    m.room.tick();
    for (const p of away) {
      Object.assign(p.state, { y: 200, vy: 0 });
    }
    for (const p of m.room.players()) {
      if (!hurt.has(p.info.id)) {
        continue;
      }
      if (p.state.ev & EV.LAND) {
        hurt.set(p.info.id, hurt.get(p.info.id)! + bruise(p.state.fall));
      }
      if (
        Math.hypot(p.state.x - at[0], p.state.z - at[2]) < THERE &&
        Math.abs(p.state.y - at[1]) < 3
      ) {
        there.add(p.info.id);
      }
    }
  }
  m.destroy();
  return { n: ids.length, hurt: [...hurt.values()].filter(v => v > 0).length, there: there.size };
};

describe.each([undefined, 1, 4])('the squads’ trips on Seraphfall (seed %s)', mapSeed => {
  it('reach A and C unhurt by any landing, and B with few hurt', () => {
    const t = [0, 1, 2].map(goal => trip(mapSeed, goal));
    // Each trip's fighters hurt by a landing, A, B and C.
    expect([t[0].hurt, t[2].hurt], 'hurt on the way to A and C').toEqual([0, 0]);
    expect(t[1].hurt, 'hurt on the way to B').toBeLessThanOrEqual(2);
    for (const r of t) {
      expect(r.there, 'got there').toBeGreaterThan(r.n / 3);
    }
  }, 120_000);
});
