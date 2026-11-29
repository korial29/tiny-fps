// The xenomorph's rigid chitin pieces on its joints (partsOf() in xeno.ts), over its skin, but for
// those of a limb a shot burst (PlayerState.lost, limbs.ts). No DOM.
import { LIMB } from '../../shared/types';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat, solve } from '../rig';
import { swing } from '../skin';
import { FOOT_TIP, PART, partsOf } from '../xeno';
import type { Part } from '../xeno';

/** Its legs and arms (partsOf()): the shin, foot, toe and upper arm joints, left then right. */
const LIMBS_X = [
  [J.SHIN_L, J.FOOT_L, J.TOE_L, J.ARM_L],
  [J.SHIN_R, J.FOOT_R, J.TOE_R, J.ARM_R],
];

/** Whether the hand on joint `j` (J.HAND_L or J.HAND_R) went with a limb `lost`. */
export const handless = (j: number, lost = 0): boolean =>
  lost === (j == J.HAND_L ? LIMB.ARM_L : LIMB.ARM_R);

/** Puts each piece of the xenomorph posed as `s` at level of detail `lod`, less those of the LIMB `lost`. */
export const chitin = (
  s: ReturnType<typeof solve>,
  lod: number,
  put: (part: Part, at: Vec3, q: Quat) => void,
  lost = 0,
) => {
  const part = partsOf(lod);
  for (const [side, [shin, foot, toe, arm]] of LIMBS_X.entries()) {
    if (lost !== LIMB.LEG_L + side) {
      put(part[PART.SHIN], s.pos[shin], s.rot[shin]);
      put(part[PART.FOOT], s.pos[foot], s.rot[foot]);
      // The toes at the foot's end, turned as the toe joint: level on a floor (prowl()).
      put(part[PART.TOES], add(s.pos[foot], turn(s.rot[foot], FOOT_TIP)), s.rot[toe]);
      if (lod) {
        // The windows in its thigh, on the joint over the shin's.
        put(part[side ? PART.THIGH_R : PART.THIGH_L], s.pos[shin - 1], s.rot[shin - 1]);
      }
    }
    if (lost !== LIMB.ARM_L + side) {
      put(part[PART.ELBOW], s.pos[arm + 1], s.rot[arm + 1]);
      if (lod) {
        // The disc where the shoulder ends and the arm begins.
        put(part[side ? PART.CUFF_R : PART.CUFF_L], s.pos[arm], swing(s.rot, arm));
        // The window down the outside of its forearm.
        put(part[side ? PART.FOREARM_R : PART.FOREARM_L], s.pos[arm + 1], s.rot[arm + 1]);
      }
    }
  }
  put(part[PART.CHEST], s.pos[J.CHEST], s.rot[J.CHEST]);
  put(part[PART.SPINE], s.pos[J.SPINE], s.rot[J.SPINE]);
  if (lod) {
    put(part[PART.HIPS], s.pos[J.PELVIS], s.rot[J.PELVIS]);
  }
  if (lost !== LIMB.HEAD) {
    put(part[PART.HEAD], s.pos[J.HEAD], s.rot[J.HEAD]);
    if (lod) {
      put(part[PART.FINE], s.pos[J.HEAD], s.rot[J.HEAD]);
    }
  }
};
