// The bunker's small things (the user, 2026-11-29: "much more detailed"), drawn only, in flat
// colours over the rooms of bunker/rooms.ts, every box rounded (bunker/round.ts): the doorways' lintels and an open steel door, the stair's handrails, cable trays and conduits, an
// extinguisher and an electrical panel in the corridor; footlockers, ladders, a table and chairs,
// a bookshelf, a record player, posters and a rug in the dormitory; a workbench under a pegboard
// of tools, shelves of ammunition cans and a cleaning table in the armoury; a kitchen corner, a
// pantry of tins, a sofa, a second desk and its printer, filing cabinets and a wall map in the
// computer room. Nothing here collides: it stands clear of the ways a runner walks.

import type { Out } from '../../station/kit';
import { armoury } from './armoury';
import { computer } from './computer';
import { corridor } from './corridor';
import { dormitory } from './dormitory';

export const props = (o: Out) => {
  corridor(o);
  dormitory(o);
  armoury(o);
  computer(o);
};
