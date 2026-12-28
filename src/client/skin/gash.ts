// The xeno's skin less a limb a shot burst (PlayerState.lost, limbs.ts). Its lofts are not
// labelled as the man's: its head is the trunk's loft run up into the dome (PROFILE), so each
// triangle is labelled here by the limb its corners hang on most. No DOM.
import { LIMB } from '../../shared/types';
import type { Skin } from './lofts';
import { beast } from './pose';
import { parts, sever, shredding } from './severed';
import { kept, whole } from '../shape/slices';
import type { Slices } from '../shape/slices';

const { NONE, HEAD, ARM_L, ARM_R, LEG_L, LEG_R } = LIMB;
/** Per joint (JOINT in rig.ts) the LIMB it belongs to: the pelvis, spine, chest, neck and collarbones none. */
export const OWNER = [
  ...[NONE, NONE, NONE, NONE, HEAD],
  ...[NONE, ARM_L, ARM_L, ARM_L, NONE, ARM_R, ARM_R, ARM_R],
  ...[LEG_L, LEG_L, LEG_L, LEG_L, LEG_R, LEG_R, LEG_R, LEG_R],
];

/** The skin with each triangle labelled by the limb all three corners hang on most, else none. */
export const sorted = (s: Skin): Skin => {
  const at = (k: number) => OWNER[s.j[2 * k + +(s.w[k] >= 0.5)]] ?? NONE;
  const l = new Uint8Array(s.t.length / 3);
  for (let i = 0; i < l.length; i++) {
    const a = at(s.t[i * 3]);
    l[i] = a == at(s.t[i * 3 + 1]) && a == at(s.t[i * 3 + 2]) ? a : NONE;
  }
  return { ...s, l };
};

/** The xeno's skin at a level of detail without the LIMB `limb`, then the limb alone, as cut()'s. Built once. */
export const gash = (lod: number, limb: number) =>
  // After the two builds' cuts in `parts`.
  (parts[(lod + 8) * 8 + limb] ??= sever(sorted(beast(lod)), limb));

const husks: Skin[] = [];
/** The xeno's skin at a level of detail without its head and four limbs, as trunk()'s. Built once. */
export const husk = (lod: number) => husks[lod] ?? whole(husking(lod));
/** husk(), in slices. */
export const husking = (lod: number): Slices<Skin> =>
  kept(husks, lod, () => shredding(sorted(beast(lod))));
