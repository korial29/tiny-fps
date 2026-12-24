// Who the Dictator is (survival/look.ts bossId(), from the roster) and his fight's phase (from each
// snapshot, play/net.ts): what his model (dictator/) needs to dress him and to seat him on his
// throne. Outside his fight no one is.
import { ACT, PHASE } from '../../shared/boss/data';
import { bossId } from '../survival/look';

let phase = 0;
let act: number = ACT.FIGHT;
let left = 0;

/** His fight's phase as the last snapshot told it (PHASE), 0 with none. */
export const setPhase = (n: number): void => {
  phase = n;
};

/** What he is doing as the last snapshot told it (ACT), and the ticks left in it. */
export const setAct = (a: number, t: number): void => {
  [act, left] = [a, t];
};

/** His fight's phase, his act and its ticks left, for his poses (the animator's). */
export const actOf = (): { phase: number; act: number; left: number } => ({ phase, act, left });

/** Whether the runner `id` is the Dictator. */
export const isDictator = (id: number): boolean => id === bossId();

/** Whether the runner `id` is the Dictator on his throne (phase 1): seated, laughing. */
export const throned = (id: number): boolean => phase === PHASE.THRONE && isDictator(id);
