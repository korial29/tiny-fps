// What every boss's fight sounds like (the Dictator's, docs/BOSS.md; the Jarl's, docs/JARL.md): his knee,
// the toll of his empty bar, the shock wave of his rise, the player he starts to hunt; and how a
// chunk renders the sounds it banks. No DOM, no Web Audio.
import { render } from '../../render';
import type { Voice } from '../../synth';
import { SOUND } from '../../sounds';

/**
 * BOSS_KNEE: a knee of armour on the stone: the blow, the stone cracking under it, then the plates
 * settling, two short clanks.
 */
export const KNEE: Voice[] = [
  [2, 78, -1.8, 0.001, 0.04, 0.4, 0, 1, 0, 1, 1],
  [3, 3800, -4, 0.001, 0.012, 0.12, 0, 0.5, 0, 1, 0.8],
  [3, 900, -1.5, 0.002, 0.03, 0.25, 0, 0.2, 0, 1, 0.7],
  [2, 410, -0.1, 0.001, 0.005, 0.3, 0.003, 1, 0, 1, 0.24],
  [2, 1130, 0, 0.001, 0.004, 0.2, 0.003, 1, 0, 1, 0.14],
  [0, 330, -0.5, 0.001, 0.004, 0.07, 0, 0.35, 0, 1, 0.3, 0.16],
  [2, 1510, 0, 0.001, 0.003, 0.12, 0, 1, 0, 1, 0.16, 0.16],
  [0, 270, -0.5, 0.001, 0.004, 0.08, 0, 0.3, 0, 1, 0.24, 0.29],
  [2, 1270, 0, 0.001, 0.003, 0.12, 0, 1, 0, 1, 0.12, 0.29],
];

/**
 * BOSS_TOLL: his bar is empty, now: a great bell struck once, its partials (the hum, the prime, the
 * minor third, the fifth, the octave, two above) sagging a little, as stunned as he is. It rings away
 * in under 2 s, nothing held.
 */
export const TOLL: Voice[] = [
  [3, 3200, -3, 0.001, 0.008, 0.07, 0, 0.5, 0, 1, 0.5],
  [2, 73.4, -0.04, 0.001, 0.05, 1.8, 0.002, 1, 0, 1, 0.65],
  [2, 146.8, -0.05, 0.001, 0.04, 1.6, 0.004, 1, 0, 1, 0.6],
  [2, 174.6, -0.05, 0.001, 0.03, 1.3, 0.004, 1, 0, 1, 0.35],
  [2, 220, -0.05, 0.001, 0.02, 1, 0.005, 1, 0, 1, 0.24],
  [2, 293.7, -0.05, 0.001, 0.02, 1.1, 0.004, 1, 0, 1, 0.34],
  [2, 587, -0.04, 0.001, 0.01, 0.6, 0.004, 1, 0, 1, 0.2],
  [2, 881, -0.03, 0.001, 0.01, 0.4, 0.004, 1, 0, 1, 0.14],
];

/** BOSS_SHOCK: the wave of his RISE: a burst, then the air swept outwards over a boom that dives. */
export const WAVE: Voice[] = [
  [3, 6000, -4, 0.001, 0.012, 0.1, 0, 0.6, 0, 1, 0.7],
  [2, 95, -1.8, 0.001, 0.08, 0.6, 0, 1, 0, 1, 1],
  [2, 46, -0.4, 0.004, 0.1, 0.8, 0, 1, 0, 1, 0.7],
  [3, 4200, -2.2, 0.05, 0.08, 0.6, 0, 0.35, 0, 1, 0.75, 0.02],
  [1, 220, -2.5, 0.002, 0.06, 0.4, 0.05, 0.15, 0, 1, 0.4],
];

/** BOSS_MARK: he hunts this player: two short soft pulses, the leitmotif's tritone down. */
export const ALARM: Voice[] = [
  [0, 830.6, 0, 0.004, 0.05, 0.06, 0, 0.3, 0, 1, 0.5],
  [0, 587.3, 0, 0.004, 0.06, 0.12, 0, 0.3, 0, 1, 0.5, 0.12],
];

/** Those four in a table of layers, as render() reads one, for a boss's chunk to add his own to. */
export const commonLayers = (): Voice[][] => {
  const layers: Voice[][] = [];
  layers[SOUND.BOSS_KNEE] = KNEE;
  layers[SOUND.BOSS_TOLL] = TOLL;
  layers[SOUND.BOSS_SHOCK] = WAVE;
  layers[SOUND.BOSS_MARK] = ALARM;
  return layers;
};

/** `a` with `b` over it, within [-1, 1]: a sound and the cry of who makes it. */
export const over = (a: Float32Array, b: Float32Array): Float32Array =>
  Float32Array.from({ length: Math.max(a.length, b.length) }, (_, i) =>
    Math.tanh((a[i] ?? 0) + (b[i] ?? 0)),
  );

/** The sounds a boss's chunk banks. */
export interface Bank {
  /** Their ids, in the order they are banked. */
  ids: readonly number[];
  /** The sound `id` rendered, once a page. */
  samples(id: number): Float32Array;
}

/** The bank of `layers`, `make` rendering one of them. */
export const bankOf = (
  layers: Voice[][],
  make: (id: number) => Float32Array = id => render(id, layers),
): Bank => {
  const done = new Map<number, Float32Array>();
  return {
    ids: layers.flatMap((v, id) => (v ? [id] : [])),
    samples(id) {
      let s = done.get(id);
      if (!s) {
        s = make(id);
        done.set(id, s);
      }
      return s;
    },
  };
};
