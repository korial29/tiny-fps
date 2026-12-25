// Red's ways out of the Dictator's told blows (docs/BOSS.md): off a bolt's mark, out of the line of a
// heavy blow or a charge. Pure; bot/boss/goal.ts turns them into keys.
import { BOLT_R, WARN } from '../../boss/acts';
import { forward, norm } from '../../physics/maths';
import type { PlayerState, Strike } from '../../types';
import { flat } from '../geometry';
import { BOLT_CLEAR, DODGE_LANE, DODGE_NEAR, DODGE_WAY } from './data';

/**
 * The way red `p` leaves the bolts about to fall, as a yaw: of the eight round it the one that ends
 * the farthest from them, DODGE_WAY on, where `open` lets it; undefined when it stands clear.
 * Those told less than `react` ticks ago it has not seen yet.
 */
export const boltDodge = (
  p: PlayerState,
  strikes: readonly Strike[],
  react: number,
  open: (yaw: number) => boolean,
): number | undefined => {
  const seen = strikes.filter(s => s.t <= WARN - react);
  const gap = (x: number, z: number) =>
    Math.min(...seen.map(s => flat(x, z, s.x, s.z))) - BOLT_R - BOLT_CLEAR;
  if (!seen.length || gap(p.x, p.z) >= 0) {
    return undefined;
  }
  let best: number | undefined;
  let most = gap(p.x, p.z);
  for (let k = 0; k < 8; k++) {
    const yaw = (k * Math.PI) / 4;
    const [fx, fz] = forward(yaw);
    const g = Math.min(0.5, gap(p.x + fx * DODGE_WAY, p.z + fz * DODGE_WAY));
    if (g > most && open(yaw)) {
      [best, most] = [yaw, g];
    }
  }
  return best;
};

/**
 * The way red `p` steps out of the line of a blow told from `him` along `aim`, square to it on the side
 * it stands: a charge's (`charge`), or a heavy blow's near him. Undefined when it is out of it.
 */
export const lineDodge = (
  p: PlayerState,
  him: PlayerState,
  aim: number,
  charge: boolean,
): number | undefined => {
  const [fx, fz] = forward(aim);
  const [dx, dz] = [p.x - him.x, p.z - him.z];
  const ahead = dx * fx + dz * fz;
  // Left of his look is positive: (fz, -fx) is his left.
  const side = dx * fz - dz * fx;
  const near = charge
    ? ahead > -1 && Math.abs(side) < DODGE_LANE
    : ahead > -1 && Math.hypot(dx, dz) < DODGE_NEAR && Math.abs(side) < DODGE_LANE + 0.7;
  return near ? norm(aim + (side >= 0 ? Math.PI / 2 : -Math.PI / 2)) : undefined;
};
