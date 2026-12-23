// Seraphfall's scenery (docs/SERAPH.md), loaded with its own chunk when a match starts there: the
// fallen angel drawn over the map's ghost brushes, and what of it nobody touches. Nothing else
// imports these meshes.
import type { WorldDef } from '../../shared/world';
import type { Crests } from '../emblem/crests';
import type { Decor } from '../render';
import { sculpture } from '../seraph';
import { crest } from './crest/crest';
import { look } from './look';

/** The sculpture, a family at a time, a yield between two (tasks.ts drive()); a generated map's own (WorldDef.remains); last the factions' `crests` at its camps (crest/crest.ts). */
export default function* (
  def: WorldDef,
  crests: Crests = [[], []],
): Generator<undefined, Decor, undefined> {
  const made = yield* sculpture(def.remains);
  yield;
  // concat(), not push(...): a spread of a million numbers overflows the stack.
  return { ...made, land: made.land.concat(crest(crests, def.remains?.tint)), ...look() };
}
