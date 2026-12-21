// A landing barge's sounds rendered into samples (data.ts) as the game's own layers are
// (render.ts), for the landing's chunk to bank (Audio.bank()); the engine joined into a loop by
// seam(), as audio.ts does the loops it renders. No DOM, no Web Audio.
import { render } from '../render';
import type { Voice } from '../synth';
import { SOUND } from '../sounds';
import { seam } from '../voices';
import { ENGINE, RAMP } from './data';

/** The barge's sounds, by their SOUND id, as render() reads a table of layers. */
const LAYERS: Voice[][] = [];
LAYERS[SOUND.BARGE_ENGINE] = ENGINE;
LAYERS[SOUND.BARGE_RAMP] = RAMP;

/** The ids the landing's chunk banks. */
export const BARGE_SOUNDS: readonly number[] = [SOUND.BARGE_ENGINE, SOUND.BARGE_RAMP];

const done = new Map<number, Float32Array>();
/** The barge's sound `id` rendered (the engine seamed into its loop), once a page. */
export const bargeSamples = (id: number): Float32Array => {
  let s = done.get(id);
  if (!s) {
    s = render(id, LAYERS);
    s = id == SOUND.BARGE_ENGINE ? seam(s) : s;
    done.set(id, s);
  }
  return s;
};
