// The blade's hum (data.ts HUM), for him who holds it alone, hardly heard. Nothing else asks for it: without this file the sabre is silent
// between two moves.
import type { Audio, Loop } from '../audio';
import { SOUND } from '../sounds';

/** Whether his blade is `out`, each frame or as it changes: the hum comes and goes with it. */
export const createHum = (audio: Pick<Audio, 'loop'>): ((out: boolean) => void) => {
  let hum: Loop | undefined;
  let was = false;
  return out => {
    if (out !== was) {
      was = out;
      hum ??= audio.loop(SOUND.SABRE_HUM);
      hum.set(+out, 1);
    }
  };
};
