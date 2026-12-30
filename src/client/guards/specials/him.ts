// The guards' chief as he is drawn this frame (guards/draw.ts), for what is drawn round him (pass.ts): where he stands, how fast he goes,
// and where round him his blade is. Kept from frame to frame, nothing allocated.
import type { Vec3 } from '../../mesh';
import type { Quat } from '../../rig';
import type { PlayerState } from '../../../shared/types';
import { HALBERD } from '../data/halberd';

/** How high on the halberd the middle of its head is. */
const HEAD = HALBERD.blade[0][1];

export const him = {
  /** Drawn since the pass last read it. */
  seen: false,
  at: [0, 0, 0] as Vec3,
  vx: 0,
  vz: 0,
  /** Radians round him from +x to +z, and metres over his feet. */
  turn: 0,
  tall: 1,
};

/** He is drawn as `p`, his halberd's butt at `at`, turned `q`. */
export const seeHim = (p: PlayerState, at: Vec3, [x, y, z, w]: Quat): void => {
  him.seen = true;
  [him.at[0], him.at[1], him.at[2]] = [p.x, p.y, p.z];
  [him.vx, him.vz] = [p.vx, p.vz];
  him.turn = Math.atan2(
    at[2] + 2 * (y * z + w * x) * HEAD - p.z,
    at[0] + 2 * (x * y - w * z) * HEAD - p.x,
  );
  him.tall = at[1] + (1 - 2 * (x * x + z * z)) * HEAD - p.y;
};
