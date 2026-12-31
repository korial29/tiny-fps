// The way out of the gorge blown and buried, rendered (data.ts). No DOM, no Web Audio.
import { bandpass } from '../../bandpass';
import { forge } from '../../katana/forge';
import { RATE, mulberry } from '../../synth';
import { BIG, BLAST, DUST, RUMBLE, SMALL, STONE, UNDER } from './data';
import type { Rock } from './data';

const TAU = 2 * Math.PI;

/** The small rocks, thickest at the start, the later the fainter. */
const small = (): Rock[] => {
  const rand = mulberry(394);
  const some = () => (rand() + 1) / 2;
  const { many, from, to, low, high, vol } = SMALL;
  return Array.from({ length: many }, () => {
    const u = some() ** 1.6;
    return [
      from + (to - from) * u,
      low * (high / low) ** some(),
      vol * (0.25 + 0.75 * some()) * (1 - 0.75 * u),
    ];
  });
};

/** One rock on the others, laid into `out`: its dull knock, then what it crushes. */
const land = (out: Float32Array, [late, hz, vol]: Rock, seed: number) => {
  const { modes, rings, crunch } = STONE;
  const rand = mulberry(seed);
  const pass = bandpass(RATE);
  // The bigger, the longer.
  const long = rings * Math.min(1, (90 / hz) ** 0.9);
  const dies = crunch.dies * Math.min(2, (260 / hz) ** 0.5);
  const from = Math.round(late * RATE);
  const n = Math.min(out.length - from, Math.round(7 * Math.max(long, dies) * RATE));
  const at = Math.min(5200, crunch.times * hz);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    let x = 0;
    for (const [ratio, share] of modes) {
      x += share * Math.sin(TAU * hz * ratio * t) * Math.exp((-t * ratio) / long);
    }
    x += crunch.share * pass(rand(), at, crunch.q) * Math.exp(-t / dies);
    out[from + i] += UNDER * vol * x * Math.min(1, t / 0.0015, (n - i) / 200);
  }
};

export const rockfall = (): Float32Array => {
  const beds = [BLAST, RUMBLE, DUST].map((b, i) => forge(b, 395 + i));
  const out = new Float32Array(Math.max(...beds.map(b => b.length)));
  beds.forEach(b => b.forEach((x, i) => (out[i] += x)));
  [...BIG, ...small()].forEach((r, i) => land(out, r, 400 + i));
  return out;
};
