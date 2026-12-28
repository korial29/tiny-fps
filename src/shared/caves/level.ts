// The caves' WorldDef (map.data.ts, layout.ts, places.ts): the arena of the conquest's first level (docs/CAVES.md).
import type { WorldDef } from '../world';
import { carving } from './layout';
import { KILL, TINTS } from './map.data';
import { CAVES_PLACES, JUMPS } from './places';

const start = CAVES_PLACES.parts[0].back;

export const CAVES: WorldDef = {
  armor: true,
  name: 'The Caves',
  tag: 'A lost corner of the planet, far under its rock',
  lore: 'The Dictator judged us too dangerous for his jails: he threw us down a shaft at the end of the world. Something lives down here. The only way out is up.',
  /** Cut out of the rock at first use (layout.ts carving()): the page that only lists the maps does not pay for it. */
  get brushes() {
    return carving().brushes;
  },
  tints: Object.values(TINTS),
  // No racks: he takes his weapons off the dead. The brood's own place is its nest.
  teams: [
    { base: [start[0], start[1], start[2]], spawns: [start] },
    { base: [-4, 17, 9.4], spawns: [[-4, 17, 9.4, 0]] },
  ],
  floor: KILL,
  // A low hard sun: a slanted beam down the shaft over the pit, full light in the last canyon.
  sun: { dir: [-0.2, 0.95, 0.24], color: [1.9, 1.7, 1.35] },
  sky: [
    [0.13, 0.24, 0.42],
    [0.3, 0.33, 0.36],
  ],
  fog: [0.012, 0.02, 0.026, 0.006],
  jumps: JUMPS,
  scenery: 'caves',
  caves: CAVES_PLACES,
};
