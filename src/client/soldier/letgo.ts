// How a bump's stagger takes the arms off what they hold (gait/stagger.ts, stance.ts).
import { limit } from '../ragdoll/limits';
import { JOINT as J, slerp } from '../rig';
import type { Quat } from '../rig';

/** The left arm's joints: off a long gun's grip in a bump's stagger. */
const LEFT_ARM: number[] = [J.CLAVICLE_L, J.ARM_L, J.FOREARM_L, J.HAND_L];
const RIGHT_ARM: number[] = [J.ARM_R, J.FOREARM_R];
/** Both arms': off the katana's guard in it. */
export const ARMS: number[] = [...LEFT_ARM, J.CLAVICLE_R, J.ARM_R, J.FOREARM_R, J.HAND_R];
/** The right wrist's and the left arm's: the gait's in it, the long gun left to the right arm. */
const UNHELD: number[] = [J.HAND_R, ...LEFT_ARM];

/**
 * Joint `j` of a long gun's hold (`q`) as a bump's stagger lets go of it by `free` toward the gait's
 * (`gait`): the left arm off the grip, the right arm keeping the gun inside a body's reach
 * (ragdoll/limits.ts) as the trunk is thrown. The left wrist comes off first: turned with the
 * forearm, it was wrung.
 */
export const letGo = (q: Quat, j: number, gait: Quat, free: number): Quat =>
  UNHELD.includes(j)
    ? limit(j, slerp(q, gait, j == J.HAND_L ? Math.min(1, 2 * free) : free))
    : RIGHT_ARM.includes(j)
      ? slerp(q, limit(j, q), free)
      : q;
