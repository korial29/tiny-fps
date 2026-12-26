// The katana's steel, rendered: what synth.ts's voices cannot give, air torn in a narrow band (its
// low-passed noise is always broad) and a struck blade's fine beating partials. No DOM, no Web Audio.
import { bandpass } from '../bandpass';
import { RATE, mulberry } from '../synth';

/**
 * Noise in a narrow band: hz at its start, at its peak and at its end; sharpness; the seconds it
 * starts late, rises and falls; volume; how much it tears, 0 (smooth) to 1 (in shreds).
 */
export type Air = [
  from: number,
  at: number,
  to: number,
  q: number,
  late: number,
  rise: number,
  fall: number,
  vol: number,
  tear?: number,
];

/**
 * A partial: hz, slide in octaves a second, the seconds it starts late, rises and falls, volume;
 * the beats a second with its twin (two near modes of a real blade: a shimmer, not a toy's bell).
 */
export type Partial = [
  hz: number,
  slide: number,
  late: number,
  rise: number,
  fall: number,
  vol: number,
  beat?: number,
];

/** A sound: its air, its partials, and how far its variants stray in pitch and length (a share). */
export interface Blow {
  air: Air[];
  steel: Partial[];
  stray?: number;
}

/** Up over `rise`, then down over `fall` as a struck thing dies away: 0 at both ends. */
const swell = (t: number, rise: number, fall: number) => {
  if (t < rise) {
    return Math.sin((Math.PI / 2) * (t / rise)) ** 2;
  }
  const k = (t - rise) / fall;
  return k < 1 ? Math.exp(-4 * k) * (1 - k) : 0;
};

/** How often a tearing noise changes its strength, times a second. */
const SHREDS = 420;

/** Renders `b` as mono samples in [-1, 1] at RATE; `seed` its noise, and its variant's strays. */
export const forge = ({ air, steel, stray = 0 }: Blow, seed: number): Float32Array => {
  const off = mulberry(seed);
  const about = () => 1 + stray * off();
  const ends = [
    ...air.map(([, , , , late, rise, fall]) => late + rise + fall),
    ...steel.map(([, , late, rise, fall]) => late + rise + fall),
  ];
  const sum = new Float64Array(Math.ceil(Math.max(...ends) * (1 + stray) * RATE) + 1);
  air.forEach(([from, at, to, q, late, rise, fall0, vol, tear = 0], n) => {
    const [pitch, fall] = [about(), fall0 * about()];
    const rand = mulberry(seed * 31 + n);
    // Twice through: a single pass leaks the lows that make a whoosh of it.
    const [one, two] = [bandpass(RATE), bandpass(RATE)];
    const start = Math.round(late * RATE);
    const every = Math.round(RATE / SHREDS);
    let [shred, wanted] = [1, 1];
    for (let i = 0; i < (rise + fall) * RATE; i++) {
      const t = i / RATE;
      const hz =
        pitch *
        (t < rise ? from * (at / from) ** (t / rise) : at * (to / at) ** ((t - rise) / fall));
      if (tear && i % every == 0) {
        wanted = 1 - tear * Math.abs(rand());
      }
      shred += (wanted - shred) * 0.05;
      sum[start + i] += vol * shred * swell(t, rise, fall) * two(one(rand(), hz, q), hz, q);
    }
  });
  for (const [hz0, slide, late, rise, fall0, vol, beat = 0] of steel) {
    const [hz, fall] = [hz0 * about(), fall0 * about()];
    const start = Math.round(late * RATE);
    let [a, b] = [0, 0];
    for (let i = 0; i < (rise + fall) * RATE; i++) {
      const t = i / RATE;
      const w = (2 * Math.PI * hz * 2 ** (slide * t)) / RATE;
      a += w;
      b += w + (2 * Math.PI * beat) / RATE;
      const x = beat ? 0.6 * Math.sin(a) + 0.4 * Math.sin(b) : Math.sin(a);
      sum[start + i] += vol * swell(t, rise, fall) * x;
    }
  }
  // tanh keeps the sum within [-1, 1], as render() does.
  return Float32Array.from(sum, Math.tanh);
};
