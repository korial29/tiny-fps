// Hunter design study. Parts share the runner's metre scale, -z facing and mesh vertex format.

import { built, marineBuild, stubs } from './marine';
import { bladeMount, cuffs } from './model/arms';
import { chestDetails } from './model/chest';
import { fit, splitArm } from './model/fit';
import { flyingDisc, harpoon, harpoonHarness } from './model/gear';
import { dreads, helmet, maskLining } from './model/head';
import { laserMount, shoulderLaser } from './model/laser';
import { legKit } from './model/legs';
import { belt, shoulderPlates } from './model/torso';
import type { Model } from './model/types';

/** The Hunter's parts at `lod`; `talon`, his zombie's: talons on his hands. */
export function hunter(lod: 0 | 1 | 2, talon = false) {
  const at = lod + 3 * +talon;
  if (built[at]) {
    return built[at]!;
  }
  const parts: Record<string, number[]> = {};
  // The order of the calls is the order of the parts, which fit() and the renderer walk.
  const m: Model = { lod, parts, out: [] };

  const chestFaces: number[] = [];
  const swordArm: number[] = [];
  const armFaces: number[] = [];
  const spotFaces: [number, number][] = [];
  const claws: [number[], number[]] = [[], []];
  const marine = [chestFaces, swordArm, armFaces, spotFaces] as const;
  parts['Marine anatomy'] = marineBuild(lod, ...marine, talon, claws);
  maskLining(m);
  dreads(m);
  harpoonHarness(m);
  cuffs(m);
  const bootCentres = legKit(m);
  helmet(m);
  const skin = parts['Marine anatomy'];
  shoulderPlates(m, chestFaces);
  belt(m);
  bladeMount(m);
  laserMount(m);
  shoulderLaser(m);
  harpoon(m);
  flyingDisc(m);
  fit(lod && talon ? { ...parts, Talons: claws[0], 'Talon stubs': claws[1] } : parts, bootCentres);
  if (claws[0].length) {
    [parts['Talons'], stubs[lod]] = claws;
  }
  if (lod) {
    chestDetails(m, chestFaces, armFaces, spotFaces);
  }
  parts['Right arm'] = splitArm(skin, swordArm);
  return (built[at] = parts);
}
