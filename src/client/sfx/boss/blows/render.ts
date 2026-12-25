// The Dictator's fight's sounds rendered into samples (data.ts) as the game's own layers are
// (sfx/render.ts), for his chunk to bank (Audio.bank()). No DOM, no Web Audio.
import { render } from '../../render';
import type { Voice } from '../../synth';
import { SOUND } from '../../sounds';
import { ALARM, HEAVE, KNEE, STAMPS, THUNDER, TOLL, WARNING, WAVE } from './data';
import { SHELL } from './shell/data';

/** The fight's sounds, by their SOUND id, as render() reads a table of layers. */
const LAYERS: Voice[][] = [];
LAYERS[SOUND.BOSS_WARN] = WARNING;
LAYERS[SOUND.BOSS_BOLT] = THUNDER;
LAYERS[SOUND.BOSS_WIND] = HEAVE;
LAYERS[SOUND.BOSS_RUN] = STAMPS;
LAYERS[SOUND.BOSS_KNEE] = KNEE;
LAYERS[SOUND.BOSS_TOLL] = TOLL;
LAYERS[SOUND.BOSS_SHOCK] = WAVE;
LAYERS[SOUND.BOSS_MARK] = ALARM;
SHELL.forEach((v, i) => (LAYERS[SOUND.BOSS_ASSEMBLE + i] = v));

/** The ids his chunk banks. */
export const BOSS_SOUNDS: readonly number[] = LAYERS.flatMap((v, id) => (v ? [id] : []));

const done = new Map<number, Float32Array>();
/** The fight's sound `id` rendered, once a page. */
export const bossSamples = (id: number): Float32Array => {
  let s = done.get(id);
  if (!s) {
    s = render(id, LAYERS);
    done.set(id, s);
  }
  return s;
};
