// Which runner is the Dreadnought and how it is seen (docs/DREADNOUGHT.md): what the fight tells its model.
import type { DreadPose, Posed } from './pose';

/** Its look, plain flags: all false is FORTRESS, whole. */
export interface DreadLook {
  /** Its vents up and red-hot: overheated, it takes everything from everywhere. */
  open: boolean;
  /** CORE: the front plates torn off, the reactor bare in its chest, the hull burnt. */
  core: boolean;
  /** Dark: its reactor out, its eye off. */
  dead: boolean;
}

/** Its states in the fight's order: whole, overheated, bare, bare and overheated, dead. */
export const LOOKS: readonly DreadLook[] = [
  { open: false, core: false, dead: false },
  { open: true, core: false, dead: false },
  { open: false, core: true, dead: false },
  { open: true, core: true, dead: false },
  { open: false, core: true, dead: true },
];

let who: number | undefined;
let look: DreadLook = LOOKS[0];
let pose: DreadPose | undefined;

/** The runner `id` is the Dreadnought, seen as `l`, in the pose `p` or as it stands; nobody is with none. */
export const setDread = (id: number | undefined, l: DreadLook = LOOKS[0], p?: DreadPose): void => {
  [who, look, pose] = [id, l, p];
  drawn.at = undefined;
};
/** The Dreadnought's look when the runner `id` is it. */
export const dreadOf = (id: number): DreadLook | undefined => (id === who ? look : undefined);
export const poseOf = (): DreadPose | undefined => pose;

/** Its joints as last drawn, for its muzzle, its lens and its reactor (pose.ts pointOf()). */
export const drawn: { at?: Posed } = {};
