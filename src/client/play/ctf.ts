import type { PlayerState, Snapshot } from '../../shared/types';
import { zoneHeld } from '../survival/look';
import { extractAt } from '../vip/state';
import { platesOf, vestsOf } from '../../shared/world';
import type { build } from '../../shared/world';
import { flagDraws } from '../flag/flag';
import { packsOf } from '../render/props';
import type { RackSet } from '../render/props';

/** What each team has by its base: the same lists in the order of the map's teams. */
export interface TeamLists {
  bases: ReturnType<typeof build>['def']['teams'][number]['base'][];
  racks: ReturnType<typeof build>['def']['teams'][number]['rack'][];
  blades: ReturnType<typeof build>['def']['teams'][number]['blade'][];
  rails: ReturnType<typeof build>['def']['teams'][number]['rail'][];
  rifles: ReturnType<typeof build>['def']['teams'][number]['rifle'][];
  /** The flak shotgun's racks (absent in older lists: none). */
  flaks?: ReturnType<typeof build>['def']['teams'][number]['flak'][];
  /** The rocket launcher's racks (absent in older lists: none). */
  rockets?: ReturnType<typeof build>['def']['teams'][number]['rocket'][];
}

/** The flags, bases, racks and packs the renderer and the lights draw, from the latest snapshot. */
export const ctfOf = (
  world: ReturnType<typeof build>,
  match: Snapshot,
  who: (id: number) => PlayerState | undefined,
  { bases, racks, blades, rails, rifles, flaks, rockets }: TeamLists,
  rackSet: RackSet,
  /** The landing's round tick the barges are drawn at (Predictor.landing()). */
  landing?: number,
) => ({
  landing,
  lanes: match.assault?.lanes,
  // From the snapshot, so it is right after the swap, for who joins late and whoever landed first.
  holder: match.assault && 1 - match.assault.attack,
  // The landing has no flag: no base pad, nor its glow (render/vision.ts zones() neither; the
  // user, 2026-12-21: the level pads cut through the hill's slope).
  bases: world.def.assault ? [] : bases,
  flags: flagDraws(match.flags, bases, who),
  zone: zoneHeld(match.zone),
  // Escort's extraction, as the roster told it (vip/state.ts); none in the other modes.
  extract: extractAt(),
  racks,
  blades,
  rails,
  rifles,
  flaks,
  rockets,
  rackSet,
  packs: packsOf(world.def.packs, match.packs),
  ammo: packsOf(world.def.ammo, match.packs, world.def.packs?.length),
  cells: packsOf(
    world.def.cells,
    match.packs,
    (world.def.packs?.length ?? 0) + (world.def.ammo?.length ?? 0),
  ),
  vests: packsOf(
    vestsOf(world),
    match.packs,
    (world.def.packs?.length ?? 0) + (world.def.ammo?.length ?? 0) + (world.def.cells?.length ?? 0),
  ),
  furies: packsOf(
    world.def.furies,
    match.packs,
    (world.def.packs?.length ?? 0) +
      (world.def.ammo?.length ?? 0) +
      (world.def.cells?.length ?? 0) +
      vestsOf(world).length,
  ),
  plates: packsOf(
    platesOf(world),
    match.packs,
    (world.def.packs?.length ?? 0) +
      (world.def.ammo?.length ?? 0) +
      (world.def.cells?.length ?? 0) +
      vestsOf(world).length +
      (world.def.furies?.length ?? 0),
  ),
});
