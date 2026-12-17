// Seraphfall's scenery (docs/SERAPH.md), loaded with its own chunk when a match starts there: the
// fallen angel drawn over the map's ghost brushes, and what of it nobody touches. Nothing else
// imports these meshes.
import type { WorldDef } from '../../shared/world';
import type { Decor } from '../render';
import { sculpture } from '../seraph';
import { createMotes } from '../seraph-sky/motes';
import { SERAPH_SHADER } from '../seraph-sky/shader';
import { MATTER } from './glsl';
import { grain } from './grain';

/** The sculpture, a family at a time, a yield between two (tasks.ts drive()); a generated map's own (WorldDef.remains). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  return {
    ...(yield* sculpture(def.remains)),
    sky: [],
    matter: MATTER,
    grain: grain(),
    motes: createMotes,
    shader: SERAPH_SHADER,
  };
}
