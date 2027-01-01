import type { PlayerState, Snapshot } from '../../shared/types';
import type { Pool } from '../../shared/infiltration/pools';
import type { WeakScene } from '../render/scene';
import type { Point } from '../assault/objective';
import { zoneHeld } from '../survival/look';
import { extractAt } from '../vip/state';
import { platesOf, vestsOf } from '../../shared/world';
import type { build } from '../../shared/world';
import { flagDraws } from '../flag/flag';
import { dueOf } from './due';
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

/** The racks and the packs there to take, from the latest snapshot. */
const laid = (
  world: ReturnType<typeof build>,
  match: Snapshot,
  { racks, blades, rails, rifles, flaks, rockets }: TeamLists,
) => ({
  racks,
  blades,
  rails,
  rifles,
  flaks,
  rockets,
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

/** The flags, bases, racks and packs the renderer and the lights draw, from the latest snapshot. */
export const ctfOf = (
  world: ReturnType<typeof build>,
  match: Snapshot,
  who: (id: number) => PlayerState | undefined,
  lists: TeamLists,
  rackSet: RackSet,
  /** The landing's round tick the barges are drawn at (Predictor.landing()). */
  landing?: number,
  /**
   * Leaves the racks and the packs out (a page's view, play/frame/overview.ts `bare`): no vertex of
   * theirs this frame, nothing unloaded. Their meshes are built and sent at the load (render/shots.ts
   * warmSteps()), so the flag turns either way at no cost (the user, 2026-12-24).
   */
  bare = false,
  /** The landing's points at stake (assault/objective/). */
  points: readonly Point[] = [],
  /** The night fort's searchlights (Predictor.lamps()). */
  pools?: readonly Pool[],
  /** Its weak spots (Match.weak). */
  weak?: WeakScene,
  /** Each player's team: whom the landing's next barges come for (due.ts). */
  team: (id: number) => number | undefined = () => undefined,
) => ({
  points,
  landing,
  pools,
  weak,
  lanes: match.assault && dueOf(match, team),
  // From the snapshot, so it is right after the swap, for who joins late and whoever landed first.
  holder: match.assault && 1 - match.assault.attack,
  duel: match.boss && match,
  caves: match.caves,
  // The landing has no flag: no base pad, nor its glow (render/vision.ts zones() neither; the
  // user, 2026-12-21: the level pads cut through the hill's slope).
  // Nor the Jarl's den (docs/JARL.md): a red disc on his sand is where he lands or where his axe goes, nothing else.
  // Nor the Dreadnought's yard, nor Kazehime's nave.
  // Nor the night fort (docs/INFILTRATION.md): a glow would light the start and tell the officer's building. Nor the insurgent city, as well.
  bases:
    world.def.assault ||
    world.def.den ||
    world.def.yard ||
    world.def.altar ||
    world.def.fort ||
    world.def.revolt
      ? []
      : lists.bases,
  flags: flagDraws(match.flags, lists.bases, who),
  zone: zoneHeld(match.zone),
  // Escort's extraction, as the roster told it (vip/state.ts); none in the other modes.
  extract: extractAt(),
  rackSet,
  ...(bare ? {} : laid(world, match, lists)),
});
