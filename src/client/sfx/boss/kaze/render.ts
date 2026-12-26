// Kazehime's fight's sounds rendered into samples (data.ts), her voice over theirs, for her chunk to bank
// (Audio.bank()); the storm joined into a loop. No DOM, no Web Audio.
import { render } from '../../render';
import { SOUND } from '../../sounds';
import { scream, seam } from '../../voices';
import { bankOf, commonLayers, over } from '../blows/common';
import { HER_CRIES, VOICES } from './data';

const LAYERS = commonLayers();
for (const [id, voices] of Object.entries(VOICES)) {
  LAYERS[+id] = voices;
}

/** The ids her chunk banks, and the fight's sound `id` rendered, once a page. */
export const { ids: KAZE_SOUNDS, samples: kazeSamples } = bankOf(LAYERS, id => {
  const s = render(id, LAYERS);
  const cry = HER_CRIES[id];
  return cry ? over(s, scream(cry)) : id === SOUND.KAZE_STORM ? seam(s) : s;
});
