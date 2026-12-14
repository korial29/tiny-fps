// Landfall's bunker as drawn (the user, 2026-11-29; shared/beach/bunker.ts): its hatch in the
// clearing, its rooms dressed, its computer and the dead man by it, in the scenery's vertex
// layout. Drawn once, with Landfall's
// chunk (landfall.ts); the button's cap and the terminal's screen move and are drawn each frame
// (station/button.ts, bunker/screen.ts).
import type { WorldDef } from '../../shared/world';
import { corpse } from './corpse';
import { hatch } from './hatch';
import { props } from './props/assembly';
import { rooms } from './rooms';
import { shaft } from './shaft';
import { terminal } from './terminal';

export const bunker = (def: WorldDef): number[] => {
  const o: number[] = [];
  if (def.station?.kind === 'bunker') {
    hatch(o);
    shaft(o);
    rooms(o);
    terminal(o, def.station);
    props(o);
    corpse(o);
  }
  return o;
};
