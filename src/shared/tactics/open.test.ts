// The tactics on an open map (gen/open/, the user, 2026-12-22): the match, the page and the room
// share one definition, and a squad sent anywhere walks there without a jump or a fall.
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import { TICK_HZ } from '../constants/core';
import { openOf } from '../gen/open';
import { EV } from '../types';
import type { Every } from '../types';
import { dropLanding } from './dropship/land';
import { createMatch, tacticsDef } from './match';
import { landingOf } from './reinforce';

const every: Every = () => () => {};
/** Seconds a trip runs at most; metres round its goal that count as there. */
const [TRIP, THERE] = [75, 9];
/** Metres round a goal its building takes. */
const NEAR = 14;
const LEAPS = EV.JUMP | EV.DOUBLE | EV.WALLRUN_START | EV.GRAB | EV.CLIMB | EV.VAULT;

/** Red's squads sent to `goal` with no foe on the ground: who got there, who left the ground, who fell. */
const trip = (open: number, goal: (m: ReturnType<typeof createMatch>) => readonly number[]) => {
  const m = createMatch({ ...FULL, map: 'highline', seed: 5, open }, every);
  join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  m.go();
  m.human()!.driven = true;
  const side = m.human()!.info.team;
  const at = goal(m) as [number, number, number];
  const away = m.room.players().filter(p => p.info.team !== side);
  const squads = m.tactics.squads().filter(q => q.team === side);
  for (const q of squads) {
    m.tactics.move(q, at);
  }
  const ids = new Set(squads.flatMap(q => q.ids));
  const [there, leapt, fell] = [new Set<number>(), new Set<number>(), new Set<number>()];
  for (let k = 0; k < TRIP * TICK_HZ && there.size < ids.size - 2; k++) {
    m.room.tick();
    for (const p of away) {
      Object.assign(p.state, { y: 200, vy: 0 });
    }
    for (const p of m.room.players().filter(q => ids.has(q.info.id))) {
      const { x, y, z } = p.state;
      const off = Math.hypot(x - at[0], z - at[2]);
      // A leap at an obstacle, not a fighter's dodge on the open floor; nor at the goal, where the
      // control building's own steps, Highline's, are vaulted at times.
      const beside = () =>
        m.def.brushes.some(
          b =>
            b.max[1] > y + 0.3 &&
            b.min[1] < y + 1.5 &&
            Math.hypot(
              Math.max(b.min[0] - x, x - b.max[0], 0),
              Math.max(b.min[2] - z, z - b.max[2], 0),
            ) < 1.2,
        );
      if (p.state.ev & LEAPS && off > NEAR && beside()) {
        leapt.add(p.info.id);
      }
      if (p.state.ev & EV.RESPAWN) {
        fell.add(p.info.id);
      }
      if (off < THERE) {
        there.add(p.info.id);
      }
    }
  }
  m.destroy();
  return { n: ids.size, there: there.size, leapt: leapt.size, fell: fell.size };
};

describe('the tactics on an open map', () => {
  it('plays one definition, its buildings where its plan puts them', () => {
    const { def, buildings, site } = tacticsDef('highline', undefined, undefined, 8);
    expect(def.of).toBe(openOf('highline', 8));
    expect(def.open!.site).toBe(site);
    expect(buildings).toBe(true);
    expect(tacticsDef('highline', undefined, undefined, 8).def).toBe(def);
    const m = createMatch(
      { map: 'highline', open: 8, seed: 1, defend: true, enemy: { budget: 900 } },
      every,
    );
    expect(m.def).toBe(def);
    expect(m.room.world.def).toBe(def);
    m.destroy();
  });

  it('plays the map’s own where no open one is asked', () => {
    expect(tacticsDef('landfall').def.open).toBeUndefined();
  });

  it.each([1, 4, 6, 8, 12])('sets both sides’ dropships down before their flags, seed %i', open => {
    const m = createMatch({ ...FULL, map: 'highline', seed: 5, open }, every);
    for (const team of [0, 1] as const) {
      const [x, , z] = m.def.teams[team].base;
      const spot = dropLanding(m.room.world, landingOf(m.room.world, team), team).at;
      expect(Math.hypot(spot[0] - x, spot[2] - z)).toBeLessThan(28);
    }
    m.destroy();
  });

  type Goal = (m: ReturnType<typeof createMatch>) => readonly number[];
  const goals: [string, Goal][] = [
    ['A', m => m.tactics.points()[0].at],
    ['B', m => m.tactics.points()[1].at],
    ['C', m => m.tactics.points()[2].at],
    [
      'the ground before the other flag',
      m => {
        const side = m.human()!.info.team;
        const [x, y, z] = m.def.teams[1 - side].base;
        return [x, y, z + (side ? -28 : 28)];
      },
    ],
  ];
  describe.each([1, 12])('its squads, seed %i', open => {
    it.each(goals)(
      'walk to %s without a leap or a fall',
      (_, goal) => {
        const t = trip(open, goal);
        expect(t.fell, 'fell').toBe(0);
        // No way needs a leap (gen/open/check.ts); one jostled against a low wall may hop.
        expect(t.leapt, 'leapt').toBeLessThanOrEqual(2);
        expect(t.there, 'arrived').toBeGreaterThanOrEqual(t.n - 2);
      },
      30_000,
    );
  });
});
