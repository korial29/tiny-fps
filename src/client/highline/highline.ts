// Highline's look (docs/PLAN.md), loaded with its own chunk when a match starts on a map drawn as
// the city (townly()): the bevelled brushes, the dressing of its facades, roofs and ledges
// (highline/), its own surfaces made at load and their shader code (highline/surface/). Nothing
// else imports them: the renderer reaches them through Decor.city.
import type { WorldDef } from '../../shared/world';
import type { Crests } from '../emblem/crests';
import type { Decor } from '../render';
import { createDetail, layDetail } from '../render/detail/detail';
import { flatSource } from '../render/detail/flat';
import { crest } from './crest';
import { town } from './town';
import type { Yard } from './town';
import type { createBattle } from '../boss/dread/battle';
import { traffic } from '../city/traffic';
import { city } from '../city/drawn';
import { trees } from '../city/skyline';
import { street } from '../city/street';
import { CITY_SHADER } from '../city/shader';
import { surfacing } from './surface';
import { upload } from './surface/upload';
import { CITY_HEAD, CITY_NORMAL, CITY_PIXEL, CITY_RELIEF, CITY_SPEC } from './surface/glsl';

/**
 * The city's look, drawn from each world (City.town), with no vertex of its own but the factions'
 * `crests` at the bases of the map `def`;
 * on the Dreadnought's (WorldDef.yard) with its yard, `own`'s, a chunk that its fight alone loads.
 */
export default (
  def?: WorldDef,
  crests?: Crests,
  own?: { yard: Yard; createBattle: typeof createBattle },
): Decor => ({
  land: [],
  sky: [],
  city: {
    town: world => town(world, own?.yard),
    drawn: city,
    street,
    trees,
    crests: def && crests ? crest(def, crests) : [],
    surfacing,
    flat: flatSource,
    lay: layDetail,
    detail: createDetail,
    upload,
    glsl: {
      head: CITY_HEAD,
      pixel: CITY_PIXEL,
      relief: CITY_RELIEF,
      normal: CITY_NORMAL,
      spec: CITY_SPEC,
    },
  },
  traffic,
  // What it fires and marks the floor with, in the same chunk.
  ...(own && { storm: own.createBattle }),
  shader: CITY_SHADER,
});
