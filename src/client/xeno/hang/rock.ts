// The ceiling a claw of the brood takes hold of (hang.ts): the rock as it is drawn, else the brush over it.
import { CEILING } from '../../../shared/constants/health';
import { overhead } from '../../../shared/physics/state';
import type { PlayerState } from '../../../shared/types';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import type { Rock } from './hang';
import { roofAt } from './roof';

/** How far over or under its own ceiling a claw looks for rock, metres. */
const OFF = 0.6;

/** The height of the rock over a point near `p`; none but for one under a ceiling. */
export const rockOver = (world: World, p: PlayerState): Rock | undefined => {
  if (!overhead(p)) {
    return undefined;
  }
  const y = p.y + CEILING.H;
  return (x, z) => {
    const drawn = world.def.caves && roofAt(x, z, y, OFF);
    if (drawn !== undefined) {
      return drawn;
    }
    const d = ray(world, [x, p.y, z], [0, 1, 0], CEILING.H + OFF);
    return d > 0 && d < CEILING.H + OFF ? p.y + d : undefined;
  };
};
