// The xenomorph's rigid chitin pieces on its joints (partsOf() in xeno.ts), over its skin, but for
// those of a limb a shot burst (PlayerState.lost, limbs.ts). No DOM.
import { LIMB } from '../../shared/types';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat, solve } from '../rig';
import { swing } from '../skin/pose';
import type { Part } from '../xeno/parts';
import { FOOT_TIP } from '../xeno/data/limbs';
import { PART } from '../xeno/data/parts';
import { kit } from '../classes/kit';

/** Its legs and arms (partsOf()): the shin, foot, toe and upper arm joints, left then right. */
const LIMBS_X = [
  [J.SHIN_L, J.FOOT_L, J.TOE_L, J.ARM_L],
  [J.SHIN_R, J.FOOT_R, J.TOE_R, J.ARM_R],
];

/** What chitin() and handless() take as `lost` for a shred: the head and every limb. */
export const ALL = -1;

/** The LIMB a runner down lost, ALL for a shred (limbs.ts). */
export const lostOf = (r: { cut?: { limb: number }; rest?: unknown }): number | undefined =>
  r.rest ? ALL : r.cut?.limb;

/** Whether the LIMB `limb` went with `lost` (a LIMB, or ALL). */
const off = (lost: number, limb: number) => lost === limb || lost === ALL;

/** Whether the hand on joint `j` (J.HAND_L or J.HAND_R) went with a limb `lost`. */
export const handless = (j: number, lost = 0): boolean =>
  off(lost, j == J.HAND_L ? LIMB.ARM_L : LIMB.ARM_R);

/** Puts each piece of the xenomorph posed as `s` at level of detail `lod`, less those of the LIMB `lost`. */
export const chitin = (
  s: ReturnType<typeof solve>,
  lod: number,
  put: (part: Part, at: Vec3, q: Quat) => void,
  lost = 0,
) => {
  const part = kit.xeno.partsOf(lod);
  for (const [side, [shin, foot, toe, arm]] of LIMBS_X.entries()) {
    if (!off(lost, LIMB.LEG_L + side)) {
      put(part[PART.SHIN], s.pos[shin], s.rot[shin]);
      put(part[PART.FOOT], s.pos[foot], s.rot[foot]);
      // The toes at the foot's end, turned as the toe joint: level on a floor (prowl()).
      put(part[PART.TOES], add(s.pos[foot], turn(s.rot[foot], FOOT_TIP)), s.rot[toe]);
      if (lod) {
        // The windows in its thigh, on the joint over the shin's.
        put(part[side ? PART.THIGH_R : PART.THIGH_L], s.pos[shin - 1], s.rot[shin - 1]);
      }
    }
    if (!off(lost, LIMB.ARM_L + side)) {
      put(part[PART.ELBOW], s.pos[arm + 1], s.rot[arm + 1]);
      if (lod) {
        // The disc where the shoulder ends and the arm begins.
        put(part[side ? PART.CUFF_R : PART.CUFF_L], s.pos[arm], swing(s.rot, arm));
        // The window down the outside of its forearm.
        put(part[side ? PART.FOREARM_R : PART.FOREARM_L], s.pos[arm + 1], s.rot[arm + 1]);
      }
    }
  }
  // The shoulders' hoods on the collarbones, at every level: they hold to the shoulder as the arm
  // swings under them, and stay when the arm is lost.
  put(part[PART.HOOD_L], s.pos[J.CLAVICLE_L], s.rot[J.CLAVICLE_L]);
  put(part[PART.HOOD_R], s.pos[J.CLAVICLE_R], s.rot[J.CLAVICLE_R]);
  put(part[PART.CHEST], s.pos[J.CHEST], s.rot[J.CHEST]);
  put(part[PART.SPINE], s.pos[J.SPINE], s.rot[J.SPINE]);
  if (lod) {
    put(part[PART.HIPS], s.pos[J.PELVIS], s.rot[J.PELVIS]);
  }
  if (!off(lost, LIMB.HEAD)) {
    put(part[PART.HEAD], s.pos[J.HEAD], s.rot[J.HEAD]);
    if (lod) {
      put(part[PART.FINE], s.pos[J.HEAD], s.rot[J.HEAD]);
    }
  }
};
