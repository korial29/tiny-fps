// Seraphfall's scenery (docs/SERAPH.md), loaded with its own chunk when a match starts there: the
// fallen angel drawn over the map's ghost brushes, and what of it nobody touches. Nothing else
// imports these meshes.
import type * as Altar from '../altar';
import type { WorldDef } from '../../shared/world';
import type { Crests } from '../emblem/crests';
import type { Decor } from '../render';
import { sculpture } from '../seraph';
import { crest } from './crest/crest';
import { look } from './look';

/** The sculpture, a family at a time, a yield between two (tasks.ts drive()); a generated map's own (WorldDef.remains); Kazehime's `own` nave over it (client/altar/), a chunk that her fight alone loads; last the factions' `crests` at its camps (crest/crest.ts). */
export default function* (
  def: WorldDef,
  crests: Crests = [[], []],
  own?: Pick<typeof Altar, 'nave' | 'createBattle'>,
): Generator<undefined, Decor, undefined> {
  const made = yield* sculpture(def.remains, !!own);
  yield;
  if (own) {
    made.land = made.land.concat(yield* own.nave());
    yield;
  }
  // concat(), not push(...): a spread of a million numbers overflows the stack.
  return {
    ...made,
    land: made.land.concat(crest(crests, def.remains?.tint)),
    ...look(),
    // What Kazehime throws and blows (boss/kaze/), with her nave.
    ...(own && { storm: own.createBattle }),
  };
}
