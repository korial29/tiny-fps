// Where each boss is struck and held (marks.ts): places in the own frame of the joint each is on (x to his
// right, y up, z behind him), metres, on his skin as he kneels.
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';

/** A spot on a boss: the joint it rides on, and where off it. */
export interface Spotted {
  on: number;
  at: Vec3;
}
/** The belly the fist goes into, the chest the steel does, the face the last blow lands on, and the side of his head the left hand shuts on, the way out of him there and along him. */
export interface Places {
  belly: Spotted;
  chest: Spotted;
  face: Spotted;
  grip: Spotted & { out: Vec3; along: Vec3 };
  /** The tops of his shoulders, his left then his right, that a xeno's claws go over (xeno/feast/eyes/hold.ts). */
  shoulders: readonly [Spotted, Spotted];
}

/** On the runner's joints the Dictator is drawn on. */
export const DICTATOR: Places = {
  belly: { on: J.SPINE, at: [0, 0.04, -0.15] },
  chest: { on: J.CHEST, at: [0, 0.1, -0.15] },
  face: { on: J.HEAD, at: [0, 0.1, -0.11] },
  grip: { on: J.HEAD, at: [0.09, 0.15, 0], out: [1, 0, 0], along: [0, 0.5, 0.87] },
  shoulders: [
    { on: J.CHEST, at: [-0.19, 0.2, -0.02] },
    { on: J.CHEST, at: [0.19, 0.2, -0.02] },
  ],
};
/** And the Jarl, on longer bones: his mask and his plates are thicker; held by the dreadlocks at the rim of his mask, and off the mask itself: the own hands are drawn over all he is. */
export const JARL: Places = {
  belly: { on: J.SPINE, at: [0, 0.15, -0.26] },
  chest: { on: J.CHEST, at: [0, 0.12, -0.26] },
  face: { on: J.HEAD, at: [0, 0.12, -0.16] },
  grip: { on: J.HEAD, at: [0.2, 0.13, -0.03], out: [1, 0, 0], along: [0, 0.5, 0.87] },
  shoulders: [
    { on: J.CHEST, at: [-0.26, 0.24, -0.2] },
    { on: J.CHEST, at: [0.26, 0.24, -0.2] },
  ],
};
