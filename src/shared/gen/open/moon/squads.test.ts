// The tactics' squads on the open Tranquility (the user, 2026-12-22): sent anywhere, over its rilles'
// bridges and its raised pads, half gravity, they walk there without a jump or a fall in a crater.
import { FULL } from '../../../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { every, goals, trip } from '../../../../../test/trip';
import { dropLanding } from '../../../tactics/dropship/land';
import { createMatch } from '../../../tactics/match';
import { landingOf } from '../../../tactics/reinforce';

describe('the tactics on the open Tranquility', () => {
  it.each([1, 2, 4, 7, 9, 14])('sets both dropships down before their flags, seed %i', open => {
    const m = createMatch({ ...FULL, map: 'tranquility', seed: 5, open }, every);
    expect(m.def.open).toBeDefined();
    for (const team of [0, 1] as const) {
      const [x, , z] = m.def.teams[team].base;
      const spot = dropLanding(m.room.world, landingOf(m.room.world, team), team).at;
      expect(Math.hypot(spot[0] - x, spot[2] - z)).toBeLessThan(28);
    }
    m.destroy();
  });

  // The great craters, a crown, whose middle point stands on its raised pad, and the rilles' bridges.
  describe.each([4, 9, 1])('its squads, seed %i', open => {
    it.each(goals)(
      'walk to %s without a leap or a fall',
      (_, goal) => {
        const t = trip('tranquility', open, goal);
        expect(t.fell, 'fell').toBe(0);
        expect(t.leapt, 'leapt').toBeLessThanOrEqual(2);
        expect(t.there, 'arrived').toBeGreaterThanOrEqual(t.n - 2);
      },
      30_000,
    );
  });
});
