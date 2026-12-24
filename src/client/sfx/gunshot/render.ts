// The mounted gun's sounds rendered into samples (data.ts) as the game's own layers are (render.ts),
// for the guns' chunk to bank (Audio.bank()). No DOM, no Web Audio.
import { render } from '../render';
import type { Voice } from '../synth';
import { SOUND } from '../sounds';
import { SHOT, TAIL } from './data';

/** The gun's sounds, by their SOUND id, as render() reads a table of layers. */
const LAYERS: Voice[][] = [];
LAYERS[SOUND.MOUNTED_SHOT] = SHOT;
LAYERS[SOUND.MOUNTED_TAIL] = TAIL;

/** The ids the guns' chunk banks. */
export const GUN_SOUNDS: readonly number[] = [SOUND.MOUNTED_SHOT, SOUND.MOUNTED_TAIL];

const done = new Map<number, Float32Array>();
/** The gun's sound `id` rendered, once a page. */
export const gunSamples = (id: number): Float32Array => {
  let s = done.get(id);
  if (!s) {
    s = render(id, LAYERS);
    done.set(id, s);
  }
  return s;
};
