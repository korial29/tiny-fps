// The caves' WorldDef (map.data.ts, layout.ts, places.ts): the arena of the conquest's first level (docs/CAVES.md).
import type { Brush, WorldDef } from '../world';
import { carving } from './layout';
import { KILL, TINTS } from './map.data';
import { DROWNED } from './drowned.data';
import { trunkBrushes } from './trunks';
import { CAVES_PLACES, JUMPS } from './places';
import { rockfallBrushes } from './rockfall';
import { shipBrushes } from './ship';

let brushes: Brush[] | undefined;
const start = CAVES_PLACES.parts[0].back;

export const CAVES: WorldDef = {
  armor: true,
  name: 'The Caves',
  tag: 'A lost corner of the planet, far under its rock',
  lore: 'The Dictator judged us too dangerous for his jails: he threw us down a shaft at the end of the world. Something lives down here. The only way out is up.',
  /** Cut out of the rock at first use (layout.ts carving()): the page that only lists the maps does not pay for it. */
  get brushes() {
    return (brushes ??= [
      ...carving().brushes,
      ...trunkBrushes(),
      ...shipBrushes(CAVES_PLACES.ship),
      ...rockfallBrushes(),
    ]);
  },
  tints: Object.values(TINTS),
  // No racks: he takes his weapons off the dead. The brood's own place is its nest.
  teams: [
    { base: [start[0], start[1], start[2]], spawns: [start] },
    { base: [-4, 17, 9.4], spawns: [[-4, 17, 9.4, 0]] },
  ],
  floor: KILL,
  pools: DROWNED,
  // Full day (the user, 2026-12-28): a high sun, slanted beams down the shafts (client/caves/day/), all of it in the last canyon.
  sun: { dir: [-0.2, 0.95, 0.24], color: [2.5, 2.25, 1.8] },
  sky: [
    [0.36, 0.56, 0.88],
    [0.86, 0.84, 0.78],
  ],
  fog: [0.07, 0.075, 0.08, 0.005],
  jumps: JUMPS,
  scenery: 'caves',
  caves: CAVES_PLACES,
};
