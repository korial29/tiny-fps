// The Jarl's fight's sounds rendered into samples (data.ts), his weapons' arcs (arcs.ts) and his cries over their voices, for his chunk
// to bank (Audio.bank()); the axe's flight joined into a loop. No DOM, no Web Audio.
import { blaze, level } from '../../air';
import { current } from '../../halberd/current';
import type { Current } from '../../halberd/current';
import { PEAK } from '../../halberd/data';
import { forge } from '../../katana/forge';
import { render } from '../../render';
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import { scream, seam } from '../../voices';
import { bankOf, commonLayers, over } from '../blows/common';
import { ARCS } from './arcs';
import type { Arc } from './arcs';
import { HIS_CRIES, VOICES } from './data';
import { BLOWS, FILM_CRIES, HEFT } from './film.data';

/** The axe's loop before its ends are joined, seconds: seam() takes a tenth. */
const LOOP = 2.1;
const ON = 0.002;

const LAYERS = commonLayers();
for (const [id, voices] of Object.entries(VOICES)) {
  LAYERS[+id] = voices;
}

/** The arcs `all` in one sound, each current of it rendered once however often it comes. */
const arced = (all: readonly Arc[], seed: number): Float32Array => {
  const made = new Map<Current, Float32Array>();
  for (const [what] of all) {
    made.set(what, made.get(what) ?? current(what, seed + made.size, 1));
  }
  const ends = all.map(([what, at, speed]) => at + made.get(what)!.length / speed / RATE);
  const out = new Float32Array(Math.ceil(Math.max(...ends) * RATE));
  for (const [what, at, speed, vol] of all) {
    const s = made.get(what)!;
    const from = Math.round(at * RATE);
    for (let i = Math.max(0, from); i < out.length; i++) {
      const p = (i - from) * speed;
      const k = Math.floor(p);
      if (k + 1 >= s.length) {
        break;
      }
      out[i] += vol * (s[k] + (s[k + 1] - s[k]) * (p - k));
    }
  }
  // One begun before the sound comes in over 2 ms: no click.
  for (let i = 0; i < ON * RATE; i++) {
    out[i] *= i / (ON * RATE);
  }
  return out;
};

/** His cinematic's (film.data.ts), each made its own way. The fire is the maps' (air.ts), slowed as it plays (FIRE.rate). */
const FILM: Readonly<Record<number, () => Float32Array>> = {
  [SOUND.JARL_FIRE]: blaze,
  [SOUND.JARL_HEFT]: () => current(HEFT, SOUND.JARL_HEFT * 9, PEAK),
  ...Object.fromEntries(
    Object.entries(BLOWS).map(([id, blow]) => [id, () => level(forge(blow, +id * 9), PEAK)]),
  ),
  ...Object.fromEntries(Object.entries(FILM_CRIES).map(([id, cry]) => [id, () => scream(cry)])),
};
for (const id of Object.keys(FILM)) {
  LAYERS[+id] = [];
}

/** The ids his chunk banks, and the fight's sound `id` rendered, once a page. */
export const { ids: JARL_SOUNDS, samples: jarlSamples } = bankOf(LAYERS, id => {
  if (FILM[id]) {
    return FILM[id]();
  }
  let s = render(id, LAYERS);
  const [cry, arcs] = [HIS_CRIES[id], ARCS[id]];
  if (arcs) {
    s = over(s, arced(arcs, id * 9));
  }
  // The last beat of the loop is its first's again: cut where they meet.
  return cry ? over(s, scream(cry)) : id === SOUND.JARL_AXE ? seam(s.slice(0, LOOP * RATE)) : s;
});
