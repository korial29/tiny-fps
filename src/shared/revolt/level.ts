// The insurgent city's WorldDef (docs/UPRISING.md; data.ts, layout.ts, places.ts, routes.ts): the arena of the
// conquest's uprisings, one human alone against the rebels, so it is not mirrored. First playable
// version (the user, 2027-01-01).
import { REVOLT_MAP } from '../uprising/data';
import type { TeamDef, WorldDef } from '../world';
import { REVOLT_CARD } from './card';
import { KILL } from './data';
import { BRUSHES } from './layout';
import { AMMO, PACKS, PLACES, SOLDIERS, START } from './places';
import { JUMPS } from './routes';
import { TINT } from './tints';

export const REVOLT_KEY = REVOLT_MAP;

/** The conquest's ranked rooms give the weapons by rank: no racks. */
const red: TeamDef = { base: [START[0], START[1], START[2]], spawns: SOLDIERS };
const [lx, ly, lz] = PLACES.leader;
const blue: TeamDef = {
  base: [lx, ly, lz],
  spawns: [...PLACES.relays.flatMap(r => r.spawns), PLACES.leader],
};

export const REVOLT: WorldDef = {
  // Its words and its sky.
  ...REVOLT_CARD,
  brushes: BRUSHES,
  tints: Object.values(TINT),
  teams: [red, blue],
  floor: KILL,
  packs: PACKS,
  ammo: AMMO,
  jumps: JUMPS,
  scenery: 'revolt',
  revolt: PLACES,
};
