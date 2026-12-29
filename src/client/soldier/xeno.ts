// The xeno's rigid chitin pieces on its joints (partsOf() in xeno.ts), over its skin, but for
// those of the limbs shots burst (PlayerState.lost, limbs.ts, arm.ts). No DOM.
import { LIMB } from '../../shared/types';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Quat, solve } from '../rig';
import type { Part } from '../xeno/parts';
import { FOOT_TIP } from '../xeno/data/limbs';
import { PART } from '../xeno/data/parts';
import { gash, husk, maimed } from '../skin/gash';
import type { Skin } from '../skin/lofts';
import { beast } from '../skin/pose';
import { kit } from '../classes/kit';

/** Its legs and arms (partsOf()): the shin, foot, toe and upper arm joints, left then right. */
const LIMBS_X = [
  [J.SHIN_L, J.FOOT_L, J.TOE_L, J.ARM_L],
  [J.SHIN_R, J.FOOT_R, J.TOE_R, J.ARM_R],
];

/** What a runner has lost: the limb of his death (`cut`), all of them (`rest`, a shred), the arm he lived without (`arm`, ragdoll/arm.ts). */
interface Maimed {
  cut?: { limb: number };
  rest?: unknown;
  arm?: { limb: number };
}

/** What chitin() and handless() take as `lost` for a shred: the head and every limb. */
const ALL = -1;

/** The LIMBs a runner lost, a bit each (1 << LIMB): all of them for a shred. */
export const lostOf = (r: Maimed): number =>
  r.rest ? ALL : (r.cut ? 1 << r.cut.limb : 0) | (r.arm ? 1 << r.arm.limb : 0);

/** The xeno's skin at level of detail `lod` less what the runner lost, whole or in parts. */
export const hideOf = (r: Maimed, lod: number): Skin[] => {
  const [cut, arm] = [r.cut?.limb, r.arm?.limb];
  if (r.rest) {
    return [husk(lod)];
  }
  if (cut && arm && cut !== arm) {
    return maimed(lod, arm, cut);
  }
  const limb = cut || arm;
  return [limb ? gash(lod, limb)[0] : beast(lod)];
};

/** Whether the LIMB `limb` went with `lost` (lostOf()). */
const off = (lost: number, limb: number) => (lost & (1 << limb)) !== 0;

/** Whether the hand on joint `j` (J.HAND_L or J.HAND_R) went with the limbs `lost` (lostOf()). */
export const handless = (j: number, lost = 0): boolean =>
  off(lost, j == J.HAND_L ? LIMB.ARM_L : LIMB.ARM_R);

/** Puts each piece of the xeno posed as `s` at level of detail `lod`, less those of the limbs `lost` (lostOf()). */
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
      put(
        part[side ? PART.TOES_R : PART.TOES],
        add(s.pos[foot], turn(s.rot[foot], FOOT_TIP)),
        s.rot[toe],
      );
      if (lod) {
        // Its thigh's plates and knee spur, on the joint over the shin's.
        put(part[side ? PART.THIGH_R : PART.THIGH_L], s.pos[shin - 1], s.rot[shin - 1]);
      }
    }
    if (!off(lost, LIMB.ARM_L + side)) {
      put(part[PART.ELBOW], s.pos[arm + 1], s.rot[arm + 1]);
    }
  }
  put(part[PART.CHEST], s.pos[J.CHEST], s.rot[J.CHEST]);
  if (lod) {
    put(part[PART.HIPS], s.pos[J.PELVIS], s.rot[J.PELVIS]);
  }
  if (!off(lost, LIMB.HEAD)) {
    dome(s, lod, put);
  }
};

/** Puts the pieces of the xeno's head alone, on its body or cut off it. */
export const dome = (
  s: Pick<ReturnType<typeof solve>, 'pos' | 'rot'>,
  lod: number,
  put: (part: Part, at: Vec3, q: Quat) => void,
  cut = false,
) => {
  const part = kit.xeno.partsOf(lod);
  put(part[cut ? PART.CUT : PART.HEAD], s.pos[J.HEAD], s.rot[J.HEAD]);
  if (lod) {
    put(part[PART.FINE], s.pos[J.HEAD], s.rot[J.HEAD]);
  }
};
