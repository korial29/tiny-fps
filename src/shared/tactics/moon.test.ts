// The tactics on Tranquility (lot 4, 2026-12-20): a mounted match on the hand-made crater and on
// a generated one lands both sides and plays under the moon's half gravity, its squads going
// for the points, nobody lost into the rille on the way.
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import type { Every } from '../types';
import { join } from '../../../test/bot';
import { siteIn } from './buildings/site/brushes';
import { createMatch } from './match';

const every: Every = () => () => {};

describe.each([undefined, 1])('a tactics match on Tranquility (seed %s)', mapSeed => {
  it('drops both sides by their buildings and sends their squads off', () => {
    const m = createMatch({ ...FULL, map: 'tranquility', seed: 5, mapSeed }, every);
    expect(m.buildings).toBe(true);
    expect(siteIn(m.def)).toBeDefined();
    expect(m.room.world.def).toBe(m.def);
    join(m.room, 'hero');
    m.seat();
    m.start();
    m.tactics.setup(m.human()!.info.id);
    m.go();
    const from = new Map<number, [number, number]>();
    for (let k = 0; k < 30 * TICK_HZ; k++) {
      m.room.tick();
      if (k === 8 * TICK_HZ) {
        for (const p of m.room.players()) {
          from.set(p.info.id, [p.state.x, p.state.z]);
        }
      }
    }
    expect(m.room.world.def.gravity).toBe(0.5);
    const ids = m.tactics.squads().flatMap(s => s.ids);
    expect(ids.length).toBeGreaterThan(8);
    const players = m.room.players().filter(p => ids.includes(p.info.id));
    const moved = players.filter(p => {
      const [x, z] = from.get(p.info.id) ?? [p.state.x, p.state.z];
      return Math.hypot(p.state.x - x, p.state.z - z) > 10;
    });
    expect(moved.length, 'fighters on the move').toBeGreaterThan(players.length / 2);
    // Nobody under the crater's floor (the rille's kill floor at -26).
    expect(players.filter(p => p.state.y < -3).map(p => [p.state.x, p.state.y, p.state.z])).toEqual(
      [],
    );
    m.destroy();
  }, 60_000);
});
