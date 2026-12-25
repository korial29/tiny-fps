// Which runner is Kazehime, which are her shrines, and how each is seen (docs/KAZEHIME.md): what the fight tells
// their models.
import { ACT, PHASE } from '../../shared/boss/data';
import { SHRINE } from '../../shared/boss/kaze/data';
import type { BossState } from '../../shared/types';
import type { KazePose, Posed } from './pose';

/** Her look, plain flags: all false is whole. */
export interface KazeLook {
  /** Half transparent: no blade nor shot touches her while a shrine stands. */
  spirit: boolean;
  /** EYE OF THE CYCLONE: robes torn, face cracked, circle broken. */
  torn: boolean;
  /** Her lights out. */
  dead: boolean;
}

/** Her states in the fight's order: a spirit, whole, in the eye, dead. */
export const LOOKS: readonly KazeLook[] = [
  { spirit: true, torn: false, dead: false },
  { spirit: false, torn: false, dead: false },
  { spirit: false, torn: true, dead: false },
  { spirit: false, torn: true, dead: true },
];

let who: number | undefined;
let look: KazeLook = LOOKS[1];
let pose: KazePose | undefined;
let told = false;
/** Her shrines' bodies: which of its looks each has (shrine.ts SHRINE). */
const shrines = new Map<number, number>();

/** Her joints as last drawn, for her hands, her fans and her eyes (pose.ts pointOf()). */
export const drawn: { at?: Posed } = {};

/** The runner `id` is Kazehime, seen as `l`, in the pose `p` or at rest; nobody is with none. */
export const setKaze = (id: number | undefined, l: KazeLook = LOOKS[1], p?: KazePose): void => {
  [who, look, pose, told] = [id, l, p, false];
  drawn.at = undefined;
};
/** The runner `id` is one of her shrines, in its look `n`; no longer with none. */
export const setShrine = (id: number, n?: number): void => {
  if (n === undefined) {
    shrines.delete(id);
  } else {
    shrines.set(id, n);
  }
};
/** Kazehime's look when the runner `id` is she. */
export const kazeOf = (id: number): KazeLook | undefined => (id === who ? look : undefined);
/** A shrine's look when the runner `id` is one. */
export const shrineOf = (id: number): number | undefined => shrines.get(id);
export const poseOf = (): KazePose | undefined => pose;

/** The snapshot's word on her, the runner `id`, and on her shrines; nobody is with none. */
export const tellKaze = (
  id: number | undefined,
  boss: Pick<BossState, 'phase' | 'act' | 'kaze'> | undefined,
): void => {
  shrines.clear();
  if (id === undefined || !boss) {
    if (told) {
      setKaze(undefined);
    }
    return;
  }
  [who, told] = [id, true];
  for (const s of boss.kaze?.shrines ?? []) {
    if (s.id >= 0) {
      shrines.set(s.id, +(s.hp <= SHRINE.hp / 2));
    }
  }
  look = LOOKS[boss.phase === PHASE.EYE ? 2 : boss.act === ACT.SUMMON || shrines.size > 0 ? 0 : 1];
};
