// The night fort's scenery (shared/fort/, docs/INFILTRATION.md), loaded with its own chunk when an
// infiltration starts there: its brushes bevelled, its cover, its walls' wire and trims, the holder's
// emblems, the cliffs and pines round it, and its lamps, in the `dress` of the faction that holds it. Nothing else imports these meshes. All of it
// goes with the scene's whole program: the simple one (render/detail/) has no point lights, and what
// stands under a lamp would stay black.
import type { WorldDef } from '../../shared/world';
import { build } from '../../shared/world';
import type { Crests } from '../emblem/crests';
import { bevel } from '../highline/bevel';
import { palette } from '../render/level';
import type { Decor } from '../render/scene';
import { TERRAN } from './dress/types';
import type { Dress } from './dress/types';
import { ground } from './ground';
import { holder } from './holder';
import { createLamps, heads } from './lamps';
import { land } from './land';
import { props } from './props/index';
import { rooms } from './rooms';
import { FORT_SHADER, skied } from './search/glsl';
import { createSearch } from './search/index';
import { reclad, stuffOf } from './stuff';
import { createWeak } from './weak/index';
import { works } from './works';

/** The scenery, a part at a time, a yield between two (tasks.ts drive()). */
export default function* (
  def: WorldDef,
  crests: Crests,
  dress: Dress = TERRAN,
): Generator<undefined, Decor, undefined> {
  const world = build(def);
  const pal = palette(world);
  const v = bevel(world, pal);
  reclad(v, pal, dress);
  yield;
  const s = stuffOf(v, pal, dress);
  props(v, s);
  yield;
  rooms(v, s);
  yield;
  works(v, s);
  heads(v, s);
  yield;
  land(v, s);
  ground(v, s);
  yield;
  dress.more?.(v, s);
  holder(v, crests, dress);
  const weak = createWeak(pal, dress);
  return {
    land: v,
    sky: [],
    lamps: weak.lit(createLamps()),
    shader: dress.sky ? skied(dress.sky) : FORT_SHADER,
    search: createSearch(pal),
    ...(dress.air && { air: dress.air }),
    weak,
  };
}
