import { describe, expect, it } from 'vitest';
import { TEAM_TINT } from '../../shared/map';
import { mapOf } from '../../shared/maps';
import { uses } from './vision';

// Runner vision bands a grabbable lip in glowing red: on a generated map's camp that red hid the
// blue team's colour (its tower's parapets were lips). The camp's colour stays its own.
describe('runner vision on a generated camp', () => {
  it('lays no red over a team-coloured brush', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const def = mapOf('highline', 'ctf', seed * 7919);
      for (const b of def.brushes.filter(b => TEAM_TINT.includes(b.tint!))) {
        const u = uses(def, b);
        expect(
          u.lips.length + u.stripes.length,
          `seed ${seed}: ${JSON.stringify([b.min, b.max])}`,
        ).toBe(0);
        expect(u.beam).toBe(false);
      }
    }
  });
});
