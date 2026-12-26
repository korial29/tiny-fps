// The Dreadnought's fight's sounds rendered into samples (data.ts), for its chunk to bank (Audio.bank()); the
// laser's hum cut into a loop. No DOM, no Web Audio.
import { render } from '../../render';
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import { bankOf, commonLayers } from '../blows/common';
import { LOOP, VOICES } from './data';

const LAYERS = commonLayers();
for (const [id, voices] of Object.entries(VOICES)) {
  LAYERS[+id] = voices;
}

/** The ids its chunk banks, and the fight's sound `id` rendered, once a page. */
export const { ids: DREAD_SOUNDS, samples: dreadSamples } = bankOf(LAYERS, id => {
  const s = render(id, LAYERS);
  // Whole cycles of its tones from its steady middle: it joins by itself. A cross-fade would swell where they agree.
  const from = 0.05 * RATE;
  return id === SOUND.DREAD_HUM ? s.slice(from, from + LOOP * RATE) : s;
});
