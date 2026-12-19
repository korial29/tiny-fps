// The landing's shell sounds rendered into samples (data.ts) as the game's own layers are
// (render.ts), for the landing's chunk to bank (Audio.bank()). No DOM, no Web Audio.
import { render } from '../render';
import type { Voice } from '../synth';
import { SOUND } from '../sounds';
import { BLAST, RING, WHISTLE } from './data';

/** The shell sounds, by their SOUND id, as render() reads a table of layers. */
const LAYERS: Voice[][] = [];
LAYERS[SOUND.SHELL_WHISTLE] = WHISTLE;
LAYERS[SOUND.SHELL_BLAST] = BLAST;
LAYERS[SOUND.SHELL_RING] = RING;

/** The ids the landing's chunk banks. */
export const SHELL_SOUNDS: readonly number[] = [
  SOUND.SHELL_WHISTLE,
  SOUND.SHELL_BLAST,
  SOUND.SHELL_RING,
];

const done = new Map<number, Float32Array>();
/** The shell sound `id` rendered, once a page. */
export const shellSamples = (id: number): Float32Array => {
  let s = done.get(id);
  if (!s) {
    s = render(id, LAYERS);
    done.set(id, s);
  }
  return s;
};
