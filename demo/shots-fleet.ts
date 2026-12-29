// A faction's ship at the tactics' levels of detail, for the model shots (shots-evac.ts): what the tactics would draw,
// placed as the caves place theirs.
import { placeMoving } from '../src/client/caves/ship';
import type { Berth, Motion } from '../src/client/caves/ship';
import { shipOf as hyoko } from '../src/client/dropship/hyoko/model';
import { shipOf as krigare } from '../src/client/dropship/krigare/model';
import { shipOf as terran } from '../src/client/dropship/model';
import { PIVOT, podFrames } from '../src/client/dropship/pods';
import { basis, place } from '../src/client/mesh';
import { along } from '../src/client/shape/vec';
import type { Out } from '../src/client/verts';
import { ROLE } from '../src/shared/kit';

export const drawFleet = (
  out: Out,
  role: number,
  berth: Berth,
  motion: Motion,
  lod: number,
  team: number,
) => {
  const s = (role === ROLE.HUNTER ? krigare : role === ROLE.NINJA ? hyoko : terran)(lod, team);
  place(out, s.body, berth.at, basis(berth.yaw, 0), [0, 0, 0], 1);
  const rotors = podFrames().map(({ c, axes }) => ({
    c: along(c, axes[1], PIVOT),
    axes,
    way: 1 as const,
  }));
  const { ramp, legs, lights, blades: rotor } = s;
  placeMoving(
    out,
    { still: [], pods: rotors.map(() => []), ramp, legs, lights, rotor, rotors },
    berth,
    motion,
  );
};
