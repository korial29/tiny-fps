import { FULL_FORCES } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { MAPS, mapOf } from '../maps';
import { ashore, navOf } from '../nav';
import { Room } from '../room';
import { join } from '../../../test/bot';
import { MAX_SIZE, POINTS } from './data';
import { dropLanding } from './dropship/land';
import { landingOf } from './reinforce';
import { createTactics } from './tactics';

// The tactics on a generated Highline (the conquest's lesser territories, mapOf() with a seed):
// no hand-made points nor buildings there, the points between the bases (points.ts pointsOf()).
describe.each([1, 2, 3])('the tactics on generated Highline %i', seed => {
  it('puts 3 points on the nav, lands both sides and plays without a throw', () => {
    const def = mapOf('highline', 'ctf', seed);
    expect(def).not.toBe(MAPS.highline);
    const room = new Room({ map: 'highline', seed, bots: 24, maxPlayers: 24, botSkill: 4 }, def);
    join(room, 'hero');
    const t = createTactics(room, 'highline', seed, FULL_FORCES);
    const tick = room.tick.bind(room);
    room.tick = () => {
      tick();
      t.after();
    };
    t.setup(room.players().find(p => !p.bot)!.info.id);
    const w = room.world;
    const points = t.points();
    expect(points).toHaveLength(3);
    for (const p of points) {
      expect(POINTS.highline).not.toContainEqual(p.at);
      const on = ashore(navOf(w), w, p.at);
      expect(on && Math.hypot(on[0] - p.at[0], on[2] - p.at[2]), `${p.at} off the nav`).toBe(0);
    }
    for (const team of [0, 1]) {
      const { places } = dropLanding(w, landingOf(w, team), team);
      expect(places).toHaveLength(MAX_SIZE);
      for (const q of places) {
        expect(q.every(Number.isFinite)).toBe(true);
      }
    }
    for (let k = 0; k < 2 * TICK_HZ; k++) {
      room.tick();
    }
    expect(t.squads().length).toBeGreaterThan(0);
  });
});
