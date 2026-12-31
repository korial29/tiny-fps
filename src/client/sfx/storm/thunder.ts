// The storm's thunders rendered (data.ts): the pushes of air of a broken line kilometres long, each heard after its own way to
// the ear. No tone, no echo at a steady beat. No DOM, no Web Audio.
import { level } from '../air';
import { glued } from '../glue';
import { MUSIC_RATE } from '../music';
import { mulberry } from '../synth';
import { SOUND_SPEED } from '../../weather/data';
import { band, pole } from './beds';
import { CRACK, GLUE, HEAVY, THUNDER_PEAK } from './data';
import type { Roll } from './data';

/** Seconds its end fades out over. */
const FADES = 1.2;
/** The lows no speaker gives, which would only push the limiter, Hz. */
const UNHEARD = 32;

/** The strength of each step of the line at the sample it is heard at. */
const line = (r: Roll, seed: number): Float32Array => {
  const out = new Float32Array(Math.round(r.secs * MUSIC_RATE));
  const rand = mulberry(seed);
  // From the ground up, then along the cloud: a walk that keeps a heading and breaks off it every few steps.
  // One arm of it goes away from the ear, which hears its end late, the other across.
  const way = 0.9 * rand();
  const ways = [
    { left: r.high, lean: 0.3 * rand(), way },
    { left: r.along, lean: 1.35 + 0.15 * rand(), way },
    { left: 0.7 * r.along, lean: 1.4 + 0.15 * rand(), way: way + 1.6 + 0.6 * rand() },
  ];
  const nearest = r.away;
  let [x, y, z] = [r.away, 0, 0];
  let top: [number, number, number] | undefined;
  for (const w of ways) {
    if (top) {
      [x, y, z] = top;
    }
    let [lean, turn, left] = [w.lean, w.way, 0];
    for (let gone = 0; gone < w.left; gone += r.step) {
      if (left-- <= 0) {
        // The next bend, 20 to 120 m on.
        left = (20 + 100 * ((rand() + 1) / 2) ** 2) / r.step;
        lean = w.lean + r.leans * rand();
        turn = w.way + 1.2 * r.leans * rand();
      }
      const [dx, dy, dz] = [
        Math.sin(lean) * Math.cos(turn),
        Math.cos(lean),
        Math.sin(lean) * Math.sin(turn),
      ];
      [x, y, z] = [x + dx * r.step, Math.max(y + dy * r.step, 0), z + dz * r.step];
      const d = Math.hypot(x, y, z);
      const i = Math.round(((d - nearest) / SOUND_SPEED + 0.02) * MUSIC_RATE);
      if (i >= 0 && i < out.length) {
        const side = 1 - ((x * dx + y * dy + z * dz) / d) ** 2;
        out[i] += ((0.1 + side * side) * nearest * (0.6 + 0.4 * rand())) / d;
      }
    }
    top ??= [x, y, z];
  }
  return out;
};

/** A roll: what is heard of `line`, each step a push out then in, dulled by the air more and more, and what the land answers. */
export const roll = (r: Roll, seed: number): Float32Array => {
  const steps = line(r, seed);
  const n = steps.length;
  const rand = mulberry(seed + 1000);
  const said = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (steps[i]) {
      const len = Math.round(r.push * (1 + 0.45 * rand()) * MUSIC_RATE);
      for (let j = 0; j < len && i + j < n; j++) {
        // Air is never still between: the push comes torn.
        said[i + j] += steps[i] * (1 - (2 * j) / len + 0.5 * rand());
      }
    }
  }
  const own = Math.sqrt(said.reduce((m, x) => m + x * x, 0) / n) * HEAVY;
  for (let i = 0; i < n; i++) {
    said[i] = Math.tanh(said[i] / own);
  }
  const out = said.slice();
  for (let e = 0; e < r.answers; e++) {
    // Never two at the same beat, each weaker the later it is.
    const u = (e + 0.5 + 0.5 * rand()) / r.answers;
    const late = Math.round((0.12 + r.late * u ** 1.4) * MUSIC_RATE);
    const k = pole(r.hz * (0.7 - 0.45 * u));
    const vol = 0.75 * Math.exp(-1.6 * u);
    let low = 0;
    for (let i = 0; i + late < n; i++) {
      low += (said[i] - low) * k;
      out[i + late] += low * vol;
    }
  }
  let [a, b, c, d] = [0, 0, 0, 0];
  const off = pole(UNHEARD);
  for (let i = 0; i < n; i++) {
    const t = i / MUSIC_RATE;
    const k = pole(r.hz * (r.later / r.hz) ** (t / r.secs));
    a += (out[i] - a) * k;
    b += (a - b) * k;
    c += (b - c) * off;
    d += (b - c - d) * off;
    out[i] =
      (b - c - d) *
      Math.min(1, t / r.rise) *
      Math.exp(-Math.max(0, t - r.rise) / r.spent) *
      Math.min(1, (r.secs - t) / FADES) ** 2;
  }
  return level(glued(level(out, 1), GLUE), THUNDER_PEAK);
};

/** The crack: claps that tear one into the next, uneven, the first the strongest. */
export const crack = (seed: number): Float32Array => {
  const { claps, over, dies, attack, hz, low, secs } = CRACK;
  const out = new Float32Array(Math.round(secs * MUSIC_RATE));
  const rand = mulberry(seed);
  const some = () => (rand() + 1) / 2;
  for (let c = 0; c < claps; c++) {
    const from = Math.round(over * (c ? ((c - 0.5 + some()) / claps) ** 1.2 : 0) * MUSIC_RATE);
    const vol = c ? (0.3 + 0.5 * some()) * (1 - (0.6 * c) / claps) : 1;
    const die = (dies[0] + (dies[1] - dies[0]) * (c ? some() : 0.7)) * MUSIC_RATE;
    const air = band(rand, [low, hz[0] + (hz[1] - hz[0]) * (c ? some() ** 1.5 : 1)]);
    let [torn, own] = [1, 1];
    for (let i = 0; i < 7 * die && from + i < out.length; i++) {
      // It tears: its strength jumps some hundred times a second.
      if (some() < 130 / MUSIC_RATE) {
        own = 0.35 + some();
      }
      torn += (own - torn) * 0.02;
      const rise = Math.min(1, i / (attack * MUSIC_RATE));
      out[from + i] += vol * air() * torn * rise * Math.exp(-i / die);
    }
  }
  const end = 0.3 * MUSIC_RATE;
  return level(
    out.map((x, i) => x * Math.min(1, (out.length - 1 - i) / end) ** 2),
    THUNDER_PEAK,
  );
};
