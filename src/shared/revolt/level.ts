// The insurgent city's WorldDef (docs/UPRISING.md; data.ts, layout.ts, places.ts, routes.ts): the arena of the
// conquest's uprisings, one human alone against the rebels, so it is not mirrored. First playable
// version (the user, 2027-01-01).
import { REVOLT_MAP } from '../uprising/data';
import type { TeamDef, WorldDef } from '../world';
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
  armor: true,
  name: 'The Insurgent City',
  tag: 'A rising city by night',
  lore: 'The city was ours for a week. Tonight its people hold the streets, and three transmitters call the rest to join them. Silence them, and their leader will have to come out.',
  brushes: BRUSHES,
  tints: Object.values(TINT),
  teams: [red, blue],
  floor: KILL,
  packs: PACKS,
  ammo: AMMO,
  jumps: JUMPS,
  // The moon high behind the garrison: the faces the player comes to are lit, the lanes are not.
  sun: { dir: [-0.42, 0.72, 0.55], color: [0.5, 0.58, 0.8] },
  sky: [
    [0.016, 0.022, 0.055],
    [0.13, 0.085, 0.1],
  ],
  fog: [0.07, 0.055, 0.075, 0.003],
  scenery: 'revolt',
  revolt: PLACES,
};
