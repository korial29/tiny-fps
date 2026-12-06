import { describe, expect, it } from 'vitest';
import { MAPS } from './maps';

describe('MAPS', () => {
  it('gives every team of every map the six racks: gun, katana, rail, rifle, flak shotgun and rocket launcher', () => {
    for (const [key, def] of Object.entries(MAPS)) {
      for (const [t, team] of def.teams.entries()) {
        for (const rack of ['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket'] as const) {
          expect(team[rack], `${key}, team ${t}: ${rack}`).toBeDefined();
        }
      }
    }
  });
});
