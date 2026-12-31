// The storm's four loops rendered (data.ts): noise in bands, and drops thrown one by one round the loop, those of its end
// falling into its start. No DOM, no Web Audio.
import { level } from '../air';
import { bandpass } from '../bandpass';
import { MUSIC_RATE } from '../music';
import { mulberry } from '../synth';
import { seam } from '../voices';
import { LOOP, RAIN, ROOF, SEA, WIND } from './data';
import type { Drops, Hiss } from './data';

const TAU = 2 * Math.PI;
/** A one-pole filter's share a sample at `hz`. */
export const pole = (hz: number) => 1 - Math.exp((-TAU * hz) / MUSIC_RATE);

/** Noise between two Hz, softly (one pole under, two over), about as strong whatever they are. */
export const band = (rand: () => number, [low, high]: readonly [number, number]) => {
  const [k0, k1] = [pole(low), pole(high)];
  let [a, b, c] = [0, 0, 0];
  const gain = 1 / Math.sqrt(k1);
  return () => {
    a += (rand() - a) * k1;
    b += (a - b) * k1;
    c += (b - c) * k0;
    return (b - c) * gain;
  };
};

/** `make(i)` for a loop of `secs`, its end joined to its start. */
const looped = (secs: number, make: (i: number) => number) => {
  const x = Math.round(LOOP.join * MUSIC_RATE);
  const s = new Float32Array(secs * MUSIC_RATE + x);
  // The filters settle unheard.
  for (let i = -x; i < s.length; i++) {
    const v = make(i);
    if (i >= 0) {
      s[i] = v;
    }
  }
  return seam(s, x);
};

/** Each drop a scrap of noise dulled over its own Hz, most of them weak; round the loop. */
export const patter = (out: Float32Array, { many, dies, hz, share }: Drops, seed: number) => {
  const rand = mulberry(seed);
  const some = () => (rand() + 1) / 2;
  for (let d = Math.round((many * out.length) / MUSIC_RATE); d > 0; d--) {
    const at = Math.floor(some() * out.length);
    const k = pole(hz[0] * (hz[1] / hz[0]) ** some());
    const die = (dies[0] + (dies[1] - dies[0]) * some() ** 2) * MUSIC_RATE;
    const vol = (share * some() ** 4) / Math.sqrt(k);
    let low = 0;
    for (let i = 0; i < 5 * die; i++) {
      low += (rand() - low) * k;
      out[(at + i) % out.length] += low * vol * Math.min(1, (4 * i) / die) * Math.exp(-i / die);
    }
  }
};

const falling = (secs: number, { hiss, drops }: { hiss: Hiss; drops: Drops }, seed: number) => {
  const air = band(mulberry(seed), hiss.hz);
  const out = looped(secs, () => hiss.share * air());
  patter(out, drops, seed + 1);
  return level(out, LOOP.peak);
};
export const rain = () => falling(LOOP.rain, RAIN, 394);
export const roof = () => falling(LOOP.roof, ROOF, 1395);

export const sea = (): Float32Array => {
  const { waves, rise, crash, wash, rumble, heave, fall, foam } = SEA;
  const rand = mulberry(396);
  const [a, b, c, d] = [rumble, heave, fall, foam].map(({ hz }) => band(rand, [hz[0], hz[1]]));
  return level(
    looped(LOOP.sea, i => {
      let [up, down, back] = [0, 0, 0];
      for (const [at, vol] of waves) {
        // Seconds since it broke, round the loop; as it comes, less than none.
        let t = (i / MUSIC_RATE - at + 2 * LOOP.sea) % LOOP.sea;
        t = t > LOOP.sea - rise ? t - LOOP.sea : t;
        up += vol * (t < 0 ? (1 + t / rise) ** 2 : Math.exp(-t / crash));
        if (t >= 0) {
          // It topples along the beach, not all at once.
          down += vol * Math.min(1, t / 0.35) ** 2 * Math.exp(-t / crash);
          back += vol * Math.min(1, t / 1.1) ** 2 * Math.exp(-t / wash);
        }
      }
      return (
        rumble.share * a() +
        heave.share * up * b() +
        fall.share * down * c() +
        foam.share * (back + 0.5 * down) * d()
      );
    }),
    LOOP.peak,
  );
};

export const wind = (): Float32Array => {
  const { low, high, sway, wide, share } = WIND;
  const rand = mulberry(397);
  const [a, b] = [bandpass(MUSIC_RATE), bandpass(MUSIC_RATE)];
  return level(
    looped(LOOP.wind, i => {
      const p = (TAU * i) / (LOOP.wind * MUSIC_RATE);
      const x = rand();
      // Whole turns a loop: its two ends sound alike.
      const [m, n] = [Math.sin(2 * p) + 0.5 * Math.sin(5 * p + 1), Math.sin(3 * p + 2)];
      return (
        a(x, low * (1 + 0.6 * sway * m), wide) * (1 + 0.3 * m) +
        share * b(x, high * (1 + sway * n), wide) * (1 + 0.4 * n)
      );
    }),
    LOOP.peak,
  );
};
