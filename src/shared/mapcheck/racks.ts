// The racks every team of a map in MAPS holds (docs/PLAN.md#level-design-rules-every-map): the
// test over MAPS (maps.test.ts) and the map report (`npm run map-report`) both read them.
import type { TeamDef, WorldDef } from '../world';

/** The gun, the katana, the rail gun, the rifle, the flak shotgun and the rocket launcher. */
export const RACKS = [
  'rack',
  'blade',
  'rail',
  'rifle',
  'flak',
  'rocket',
] as const satisfies readonly (keyof TeamDef)[];

/** The racks a map lacks, as 'team <n>: <rack>', the red team (0) first; none when all are there. */
export const missingRacks = (def: Pick<WorldDef, 'teams'>): string[] =>
  def.teams.flatMap((team, t) => RACKS.filter(r => !team[r]).map(r => `team ${t}: ${r}`));
