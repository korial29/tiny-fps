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
import { kept, whole } from '../shape/slices';
import type { Slices } from '../shape/slices';

/** The Hunter's parts at `lod`; `talon`, his zombie's: talons on his hands. */
export const hunter = (lod: 0 | 1 | 2, talon = false): Parts =>
  built[lod + 3 * +talon] ?? whole(hunting(lod, talon));
/** hunter(), in slices: some 200 ms near. */
export const hunting = (lod: 0 | 1 | 2, talon = false): Slices<Parts> =>
  kept(built, lod + 3 * +talon, () => sculpting(lod, talon));

type Parts = Record<string, number[]>;
function* sculpting(lod: 0 | 1 | 2, talon: boolean): Slices<Parts> {
  const parts: Record<string, number[]> = {};
  // The order of the calls is the order of the parts, which fit() and the renderer walk.
  const m: Model = { lod, parts, out: [] };

  const chestFaces: number[] = [];
  const swordArm: number[] = [];
  const armFaces: number[] = [];
  const spotFaces: [number, number][] = [];
  const claws: [number[], number[]] = [[], []];
  const marine = [chestFaces, swordArm, armFaces, spotFaces] as const;
  parts['Marine anatomy'] = yield* marineBuild(lod, ...marine, talon, claws);
  yield;
  maskLining(m);
  dreads(m);
  yield;
  harpoonHarness(m);
  cuffs(m);
  yield;
  const bootCentres = yield* legKit(m);
  yield;
  helmet(m);
  yield;
  const skin = parts['Marine anatomy'];
  yield* shoulderPlates(m, chestFaces);
  yield;
  belt(m);
  bladeMount(m);
  yield;
  yield* laserMount(m);
  yield;
  shoulderLaser(m);
  yield;
  harpoon(m);
  yield;
  flyingDisc(m);
  yield;
  fit(lod && talon ? { ...parts, Talons: claws[0], 'Talon stubs': claws[1] } : parts, bootCentres);
  if (claws[0].length) {
    [parts['Talons'], stubs[lod]] = claws;
  }
  if (lod) {
    yield;
    yield* chestDetails(m, chestFaces, armFaces, spotFaces);
    yield;
  }
  parts['Right arm'] = splitArm(skin, swordArm);
  return parts;
}
