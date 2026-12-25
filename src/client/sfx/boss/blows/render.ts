// The Dictator's fight's sounds rendered into samples (data.ts) as the game's own layers are
// (sfx/render.ts), for his chunk to bank (Audio.bank()). No DOM, no Web Audio.
import { SOUND } from '../../sounds';
import { bankOf, commonLayers } from './common';
import { HEAVE, STAMPS, THUNDER, WARNING } from './data';
import { SHELL } from './shell/data';

/** The fight's sounds, by their SOUND id, as render() reads a table of layers. */
const LAYERS = commonLayers();
LAYERS[SOUND.BOSS_WARN] = WARNING;
LAYERS[SOUND.BOSS_BOLT] = THUNDER;
LAYERS[SOUND.BOSS_WIND] = HEAVE;
LAYERS[SOUND.BOSS_RUN] = STAMPS;
SHELL.forEach((v, i) => (LAYERS[SOUND.BOSS_ASSEMBLE + i] = v));

/** The ids his chunk banks, and the fight's sound `id` rendered, once a page. */
export const { ids: BOSS_SOUNDS, samples: bossSamples } = bankOf(LAYERS);
