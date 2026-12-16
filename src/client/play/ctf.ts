import type { PlayerState, Snapshot } from '../../shared/types';
import type { build } from '../../shared/world';
import { flagDraws } from '../flag/flag';
import { packsOf } from '../render/props';
import type { RackSet } from '../render/props';

/** What each team has by its base: the same lists in the order of the map's teams. */
export interface TeamLists {
  bases: ReturnType<typeof build>['def']['teams'][number]['base'][];
}

/** The flags, bases and packs the renderer and the lights draw, from the latest snapshot. */
export const ctfOf = (
  world: ReturnType<typeof build>,
  match: Snapshot,
  who: (id: number) => PlayerState | undefined,
  { bases }: TeamLists,
  rackSet: RackSet,
) => ({
  bases,
  flags: flagDraws(match.flags, bases, who),
  rackSet,
  packs: packsOf(world.def.packs, match.packs),
  ammo: packsOf(world.def.ammo, match.packs, world.def.packs?.length),
  cells: packsOf(
    world.def.cells,
    match.packs,
    (world.def.packs?.length ?? 0) + (world.def.ammo?.length ?? 0),
  ),
  vests: packsOf(
    world.def.vests,
    match.packs,
    (world.def.packs?.length ?? 0) + (world.def.ammo?.length ?? 0) + (world.def.cells?.length ?? 0),
  ),
  furies: packsOf(
    world.def.furies,
    match.packs,
    (world.def.packs?.length ?? 0) +
      (world.def.ammo?.length ?? 0) +
      (world.def.cells?.length ?? 0) +
      (world.def.vests?.length ?? 0),
  ),
  plates: packsOf(
    world.def.plates,
    match.packs,
    (world.def.packs?.length ?? 0) +
      (world.def.ammo?.length ?? 0) +
      (world.def.cells?.length ?? 0) +
      (world.def.vests?.length ?? 0) +
      (world.def.furies?.length ?? 0),
  ),
});
