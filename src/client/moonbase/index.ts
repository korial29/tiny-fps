// What is drawn of the moon base (docs/MOON.md), red's half: the dome and its windows, the hall in
// it, the tubes, the modules' windows and what lights their insides, on the boxes of
// shared/moonbase.ts. moonscape.ts calls moonbase() and mirrors it for blue.
import { MODULES, TUBES } from '../../shared/moonbase';
import { ZED } from '../../shared/moon';
import { mirrorZ } from '../shape/mirror';
import type { WorldDef } from '../../shared/world';
import type { Out } from '../verts';
import { LINTELS, HULL } from './constants';
import { frame, panel } from './kit';
import { dressing } from './props';
import { dais } from './dais';
import { crest } from './crest';
import { CREST_ROLES } from '../emblem/crests';
import type { Crests } from '../emblem/crests';
import { teamTint } from '../survival/look';
import { dome, modules, tubes } from './shell';
import { hall } from './hall';

/** Red's half of the base: the dome, its hall, the tubes and the modules, a metal floor in the last two, a lit frame in each of their doorways. */
export const moonbase = (o: Out): void => {
  dome(o);
  hall(o);
  tubes(o);
  modules(o);
  for (const { min, max } of [...MODULES, ...TUBES]) {
    panel(o, 1, 0.02, min, max, HULL, 1.99);
  }
  for (const { min, max } of LINTELS) {
    const k = max[0] - min[0] < 1 ? 0 : 2;
    for (const at of [min[k] - 0.02, max[k] + 0.02]) {
      frame(o, k, at, min[2 - k], max[2 - k], min[1]);
    }
  }
};

/**
 * The base's furnishing, both halves, which render.ts draws beside the scenery: the flags' daises
 * (on the ghosts with a team tint, shared/moon.ts) with their team's lights, the dressing of red's
 * half and its mirror for blue, then who holds each base (crest.ts): `crests`, red's and blue's,
 * the classes (ROLE) of the factions whose emblems stand on the plinths by its door and hang by it
 * outdoors. One faction has both statues and both banners, two have one of each, the first west;
 * with none the plinths are bare and no banner hangs. Blue's are drawn in red's frame and mirrored.
 */
export const furnishing = ({ teams }: WorldDef, crests: Crests = CREST_ROLES): number[] => {
  const o: number[] = [];
  teams.forEach(({ base }, k) => dais(o, base, teamTint(k)));
  const red: number[] = [];
  dressing(red);
  for (const v of red) {
    o.push(v);
  }
  for (const x of mirrorZ(red, ZED)) {
    o.push(x);
  }
  crests.forEach((roles, team) => {
    const v: number[] = [];
    crest(v, roles, team);
    for (const x of team ? mirrorZ(v, ZED) : v) {
      o.push(x);
    }
  });
  return o;
};

export { GAPS } from './shell';
export { INDOORS, LINTELS } from './constants';
