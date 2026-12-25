// Which runner is the Dreadnought and how it is seen (docs/DREADNOUGHT.md): what the fight tells its model.
import { ACT, PHASE } from '../../shared/boss/data';
import type { BossState, DreadState } from '../../shared/types';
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
  [who, look, pose, fight] = [id, l, p, undefined];
  drawn.at = undefined;
};
/** The Dreadnought's look when the runner `id` is it. */
export const dreadOf = (id: number): DreadLook | undefined => (id === who ? look : undefined);
export const poseOf = (): DreadPose | undefined => pose;

/** Its joints as last drawn, for its muzzle, its lens and its reactor (pose.ts pointOf()). */
export const drawn: { at?: Posed } = {};

/** Its fight as a snapshot tells it: its PHASE, its ACT, the ticks left in it (0: no end told), and its own state. */
export interface Told extends Partial<DreadState> {
  phase: number;
  act: number;
  left: number;
}
let fight: Told | undefined;

/** The snapshot's word on it, the runner `id`: it plays its acts from it (acts/); nobody is with none. */
export const tellDread = (
  id: number | undefined,
  boss: Pick<BossState, 'phase' | 'act' | 't' | 'dread'> | undefined,
): void => {
  if (id === undefined || !boss) {
    if (fight) {
      setDread(undefined);
    }
    return;
  }
  who = id;
  const { phase, act, t: left } = boss;
  fight = { ...boss.dread, phase, act, left };
  // What it is drawn as before its acts say better (acts/deed.ts).
  look = LOOKS[2 * +(phase === PHASE.CORE) + +(act === ACT.VENT)];
};
/** Its fight as last told, when it is in one (its model's own pictures have none). */
export const toldOf = (): Told | undefined => fight;
