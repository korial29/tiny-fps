// The placeholder laser machine gun of the bunkers (issue #961), until the model of #963: the
// vertices of its two parts in the gun's frame (data.ts), built once. The base (a flanged foot, a
// post and a yoke) turns with the aim's yaw alone; the head (the trunnion, the receiver, the twin
// barrels and the spade grips) with its yaw and pitch; the emitters at the muzzles glow apart.
import { GUN_UP } from '../../shared/assault/data';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { lathe, rod } from '../shape/lathe';
import { disc } from '../shape/solid';
import {
  BARREL,
  BARRELS,
  DARK,
  EMITTER,
  EMITTER_AHEAD,
  EMITTER_R,
  FOOT,
  GRIPS,
  GRIP_W,
  POST_W,
  RECEIVER,
  RECEIVER_AT,
  STEEL,
  TRUNNION,
  TRUNNION_W,
  YOKE,
  YOKE_W,
} from './data';

/** The level of detail the pieces are turned at (DETAIL[1]: 7 sides, and 2 more on the lathe). */
const LOD = 1;
const ACROSS: Vec3 = [1, 0, 0];

export interface GunModel {
  base: number[];
  head: number[];
  emitters: number[];
}

/** The gun's three vertex lists, in its frame, the pivot at the origin. */
export const gunModel = (): GunModel => {
  const base: number[] = [];
  lathe(base, FOOT, LOD, [0, -GUN_UP, 0], DARK, -1, basis(0, Math.PI / 2));
  rod(base, LOD, [0, -GUN_UP + 0.07, 0], [0, YOKE[2][0][1], 0], ACROSS, POST_W, STEEL);
  for (const [a, b] of YOKE) {
    rod(base, LOD, a, b, ACROSS, YOKE_W, STEEL);
  }
  const head: number[] = [];
  lathe(head, TRUNNION, LOD, [-TRUNNION_W, 0, 0], DARK, -1, basis(-Math.PI / 2, 0));
  lathe(head, RECEIVER, LOD, RECEIVER_AT, STEEL);
  const emitters: number[] = [];
  for (const at of BARRELS) {
    lathe(head, BARREL, LOD, at, DARK);
    disc(
      emitters,
      [at[0], at[1], at[2] - EMITTER_AHEAD],
      [0, 0, -1],
      ACROSS,
      EMITTER_R,
      8,
      EMITTER,
    );
  }
  for (const [a, b] of GRIPS) {
    rod(head, LOD, a, b, ACROSS, GRIP_W, DARK);
  }
  return { base, head, emitters };
};
