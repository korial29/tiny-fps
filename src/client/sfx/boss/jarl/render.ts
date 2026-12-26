// The Jarl's fight's sounds rendered into samples (data.ts), his cries over their voices, for his chunk
// to bank (Audio.bank()); the axe's flight joined into a loop. No DOM, no Web Audio.
import { render } from '../../render';
import { SOUND } from '../../sounds';
import { scream, seam } from '../../voices';
import { bankOf, commonLayers, over } from '../blows/common';
import { HIS_CRIES, VOICES } from './data';

const LAYERS = commonLayers();
for (const [id, voices] of Object.entries(VOICES)) {
  LAYERS[+id] = voices;
}

/** The ids his chunk banks, and the fight's sound `id` rendered, once a page. */
export const { ids: JARL_SOUNDS, samples: jarlSamples } = bankOf(LAYERS, id => {
  const s = render(id, LAYERS);
  const cry = HIS_CRIES[id];
  return cry ? over(s, scream(cry)) : id === SOUND.JARL_AXE ? seam(s) : s;
});
