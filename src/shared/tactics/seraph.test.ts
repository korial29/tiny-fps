// The tactics on Seraphfall (the Seraphfall lot, 2026-12-20): a mounted match on the hand-made map
// and on generated ones (seed 4 with the buildings, seed 1 with A and C, B bare) lands both sides on
// their perches and sends their squads off, few lost into the river of lava on the way.
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { LEVEL } from '../seraph/frame';
import type { Every } from '../types';
import { join } from '../../../test/bot';
import { siteIn } from './buildings/site/brushes';
import { createMatch } from './match';

const every: Every = () => () => {};

describe.each([
  [undefined, true],
  [4, true],
  [1, true],
])('a tactics match on Seraphfall (seed %s)', (mapSeed, sited) => {
  it('drops both sides and sends their squads off, few into the lava', () => {
    const m = createMatch({ ...FULL, map: 'seraphfall', seed: 5, mapSeed }, every);
    expect(m.buildings).toBe(sited);
    expect(!!siteIn(m.def)).toBe(sited);
    expect(m.room.world.def).toBe(m.def);
    join(m.room, 'hero');
    m.seat();
    m.start();
    m.tactics.setup(m.human()!.info.id);
    m.go();
    // From their perch: the drop into Hell takes the commander's squads to A or C within 10 s.
    const from = new Map(m.room.players().map(p => [p.info.id, [p.state.x, p.state.z]]));
    const burnt = new Set<number>();
    for (let k = 0; k < 40 * TICK_HZ; k++) {
      m.room.tick();
      for (const p of m.room.players()) {
        if (p.state.y < LEVEL.lava) {
          burnt.add(p.info.id);
        }
      }
    }
    const ids = m.tactics.squads().flatMap(s => s.ids);
    expect(ids.length).toBeGreaterThan(8);
    const players = m.room.players().filter(p => ids.includes(p.info.id));
    const moved = players.filter(p => {
      const [x, z] = from.get(p.info.id) ?? [p.state.x, p.state.z];
      return Math.hypot(p.state.x - x, p.state.z - z) > 10;
    });
    // The commander's side at least: the hero's holds till he orders it.
    expect(moved.length, 'fighters on the move').toBeGreaterThan(players.length / 3);
    // Few into the lava: the bots that take the Chains' leap to the sword's guard miss it at times,
    // as in a match of capture the flag (measured 2026-12-20 over 120 s with one side on the move:
    // 0 to 3 a match on the hand-made map and seeds 1, 2, 4 and 6).
    expect(burnt.size, 'into the lava').toBeLessThanOrEqual(2);
    m.destroy();
  }, 90_000);
});
