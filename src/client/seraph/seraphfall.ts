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
import { drawnInk } from './drawn';

/** The sculpture, a family at a time, a yield between two (tasks.ts drive()); a generated map's own (WorldDef.remains). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const made = yield* sculpture(def.remains);
  yield;
  // The stone's and the iron's drawn strokes (drawn.ts, 2026-12-19), which glsl.ts reads.
  const ink = drawnInk();
  return {
    ...made,
    sky: [],
    matter: MATTER,
    grain: grain(),
    ink,
    motes: createMotes,
    shader: SERAPH_SHADER,
  };
}
