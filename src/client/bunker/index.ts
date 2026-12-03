// Landfall's bunker as drawn (the user, 2026-11-29; shared/beach/bunker.ts): its hatch in the
// clearing, its rooms dressed, its computer and the dead man by it, in the scenery's vertex
// layout. Every piece is modelled in the plan's frame, along x on the centre line, and the whole
// turned into place at the end (turn() in shared/beach/bunker.ts). Drawn once, with Landfall's
// chunk (landfall.ts); the button's cap and the terminal's screen move and are drawn each frame
// (station/button.ts, bunker/screen.ts).
import { POST, turn, veer } from '../../shared/beach';
import type { WorldDef } from '../../shared/world';
import { STRIDE } from '../mesh';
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
    // The console as the plan has it: its user west of it.
    terminal(o, { ...def.station, post: POST, front: undefined });
    props(o);
    corpse(o);
    for (let i = 0; i < o.length; i += STRIDE) {
      [o[i], o[i + 2]] = turn(o[i], o[i + 2]);
      [o[i + 3], o[i + 5]] = veer(o[i + 3], o[i + 5]);
    }
  }
  return o;
};
