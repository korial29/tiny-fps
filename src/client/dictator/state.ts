// Who the Dictator is (survival/look.ts bossId(), from the roster) and his fight's phase (from each
// snapshot, play/net.ts): what his model (dictator/) needs to dress him and to seat him on his
// throne. Outside his fight no one is.
import { PHASE } from '../../shared/boss/data';
import { bossId } from '../survival/look';

let phase = 0;

/** His fight's phase as the last snapshot told it (PHASE), 0 with none. */
export const setPhase = (n: number): void => {
  phase = n;
};

/** Whether the runner `id` is the Dictator. */
export const isDictator = (id: number): boolean => id === bossId();

/** Whether the runner `id` is the Dictator on his throne (phase 1): seated, laughing. */
export const throned = (id: number): boolean => phase === PHASE.THRONE && isDictator(id);
