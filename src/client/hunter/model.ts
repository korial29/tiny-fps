// Hunter design study. Parts share the runner's metre scale, -z facing and mesh vertex format.

import type { Vec3 } from '../mesh';

import { wristEnds } from '../katana/wrist';
import { WRIST_LIFT, WRIST_UP, stature } from './constants';
import { built, marineBuild } from './marine';
import { bladeMount, cuffs } from './model/arms';
import { chestDetails } from './model/chest';
import { fit, splitArm } from './model/fit';
import { flyingDisc, harpoon, harpoonHarness } from './model/gear';
import { dreads, helmet, maskLining } from './model/head';
import { laserMount, shoulderLaser } from './model/laser';
import { legKit } from './model/legs';
import { belt, shoulderPlates } from './model/torso';
import type { Model } from './model/types';

export { DISC_BLADE } from './model/constants';

export function hunter(lod: 0 | 1 | 2) {
  if (built[lod]) {
    return built[lod]!;
  }
  const parts: Record<string, number[]> = {};
  // The order of the calls is the order of the parts, which fit() and the renderer walk.
  const m: Model = { lod, parts, out: [] };

  const chestFaces: number[] = [];
  const swordArm: number[] = [];
  const armFaces: number[] = [];
  const spotFaces: [number, number][] = [];
  parts['Marine anatomy'] = marineBuild(lod, chestFaces, swordArm, armFaces, spotFaces);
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
  fit(parts, bootCentres);
  if (lod) {
    chestDetails(m, chestFaces, armFaces, spotFaces);
  }
  parts['Right arm'] = splitArm(skin, swordArm);
  return (built[lod] = parts);
}

/** Model-space cut trail on the same scaled mount as the baked blades. */

export const hunterWristEnds = () =>
  wristEnds([0, 0, 0], [0, 0, 0, 1]).map(
    ([x, y, z]) =>
      [
        (0.392 + WRIST_LIFT + x * 0.86) * stature * 0.9,
        (0.884 + WRIST_UP + y * 0.86) * stature,
        z * 0.86 * stature * 0.92,
      ] as Vec3,
  );
