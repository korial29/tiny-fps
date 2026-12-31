// The caves' sounds rendered into samples (data.ts), for their chunk to bank (Audio.bank()): the loops' ends joined, the
// rock's answer laid in each sound that has one, at no cost as it plays. No DOM, no Web Audio.
import { chirr, level } from '../air';
import { bandpass } from '../bandpass';
import { leapCry } from '../cry/render';
import { forge } from '../katana/forge';
import { render } from '../render';
import { SOUND } from '../sounds';
import { RATE, mulberry } from '../synth';
import type { Voice } from '../synth';
import { scream, seam } from '../voices';
import {
  AFAR,
  BIRD,
  BUBBLES,
  CHASM,
  CHIRP,
  CLATTER,
  CLAWS,
  DRIP,
  ENGINE,
  FALL,
  GRIT,
  GURGLE,
  HALL,
  LAND,
  LIFT,
  MUFFLE,
  NEAR,
  PLINK,
  RAMP,
  RATTLE,
  SCREAM,
  SCREAMED,
  SPIN,
  STEPS_HALL,
  STEPS_NEAR,
  STREAM,
  THUD,
  WARN,
  WIND,
  YELL,
} from './data';
import type { Bed, Room, Whistle } from './data';
import { LASTS, OUTSIDE } from './rockfall/data';
import { rockfall } from './rockfall/render';

const TAU = 2 * Math.PI;

/** Lines of rock that throw a sound back, seconds: four that share no period, then two that blur them. */
const WALLS = [0.0431, 0.0527, 0.0613, 0.0719];
const BLUR = [0.0113, 0.0037];

/** `s` in a `room` of the caves, its tail after it, as loud at its peak. */
export const cavern = (s: Float32Array, { secs, wet, dull }: Room): Float32Array => {
  const n = s.length + Math.round(secs * RATE);
  let tail = new Float32Array(n);
  for (const wall of WALLS) {
    const line = new Float32Array(Math.round(wall * RATE));
    // -60 dB once `secs` are over.
    const back = 10 ** ((-3 * wall) / secs);
    let low = 0;
    for (let i = 0, k = 0; i < n; i++) {
      const out = line[k];
      low += (out - low) * dull;
      line[k] = (i < s.length ? s[i] : 0) + low * back;
      tail[i] += out / WALLS.length;
      if (++k === line.length) {
        k = 0;
      }
    }
  }
  for (const late of BLUR) {
    const line = new Float32Array(Math.round(late * RATE));
    tail = tail.map((x, i) => {
      const k = i % line.length;
      const out = line[k] - 0.6 * x;
      line[k] = x + 0.6 * out;
      return out;
    });
  }
  const [top, high] = [s, tail].map(a => a.reduce((m, x) => Math.max(m, Math.abs(x)), 0));
  const share = (wet * top) / (high || 1);
  return level(
    tail.map((x, i) => x * share * Math.min(1, (n - i) / 2000) + (i < s.length ? s[i] : 0)),
    top,
  );
};

/** `s` with its edge taken off by the way it came. */
const afar = (s: Float32Array): Float32Array => {
  let low = 0;
  return s.map(x => (low += (x - low) * AFAR));
};

const sum = (...all: Float32Array[]): Float32Array => {
  const out = new Float32Array(Math.max(...all.map(s => s.length)));
  all.forEach(s => s.forEach((x, i) => (out[i] += x)));
  return out;
};

const voiced = (voices: Voice[], room: Room, peak: number) =>
  level(cavern(render(0, [voices]), room), peak);

/** Noise in the bands of `bed`, each swelling a whole number of times a loop, its end joined to its start. */
const noise = ({ secs, peak, bands }: Bed, seed: number): Float32Array => {
  const n = secs * RATE;
  const rand = mulberry(seed);
  const all = bands.map(() => bandpass(RATE));
  const s = Float32Array.from({ length: n + RATE / 2 }, (_, i) => {
    const x = rand();
    return bands.reduce(
      (y, [hz, q, share, swells], k) =>
        y + share * all[k](x, hz, q) * (0.62 + 0.38 * Math.sin(TAU * ((swells * i) / n + 0.3 * k))),
      0,
    );
  });
  return level(seam(s, RATE / 2), peak);
};

/** Bubbles in the stream, each a small rising note, round the loop's end. */
const stream = (): Float32Array => {
  const out = noise(STREAM, 316);
  const rand = mulberry(317);
  const some = (a: number, b: number) => a + ((b - a) * (rand() + 1)) / 2;
  for (let k = 0; k < STREAM.secs * BUBBLES; k++) {
    const [at, hz, fall, vol] = [
      some(0, out.length),
      some(330, 1300),
      some(0.02, 0.07),
      some(0, 1),
    ];
    let phase = 0;
    for (let i = 0; i < 4 * fall * RATE; i++) {
      const t = i / RATE;
      phase += (hz * (1 + 3 * t)) / RATE;
      out[(Math.floor(at) + i) % out.length] +=
        0.22 * vol ** 2 * Math.sin(TAU * phase) * Math.min(1, t / 0.003) * Math.exp(-t / fall);
    }
  }
  return level(out, STREAM.peak);
};

/** The insects of Landfall's forest (air.ts), at the sounds' rate. */
const insects = (): Float32Array => {
  const s = chirr();
  return Float32Array.from({ length: 2 * s.length }, (_, i) =>
    i & 1 ? (s[i >> 1] + s[((i >> 1) + 1) % s.length]) / 2 : s[i >> 1],
  );
};

const sung = (phrase: readonly Whistle[]): Float32Array => {
  const out = new Float32Array(
    Math.ceil(Math.max(...phrase.map(([late, , , , len]) => late + len)) * RATE),
  );
  for (const [late, a, b, c, len, vol] of phrase) {
    let phase = 0;
    for (let i = 0; i < len * RATE; i++) {
      const u = i / (len * RATE);
      phase += (u < 0.5 ? a + (b - a) * 2 * u : b + (c - b) * (2 * u - 1)) / RATE;
      out[Math.round(late * RATE) + i] +=
        vol *
        Math.sin(Math.PI * u) ** 1.5 *
        (Math.sin(TAU * phase) + 0.12 * Math.sin(2 * TAU * phase));
    }
  }
  return level(out, 0.6);
};

/** The scream, then through the body on his mouth. */
const muffled = (): Float32Array => {
  const { shut, over, k, back } = MUFFLE;
  let [a, b] = [0, 0];
  const s = scream(SCREAM).map((x, i) => {
    const u = Math.min(1, Math.max(0, i / RATE - shut) / over);
    const open = k ** u;
    a += (x - a) * open;
    b += (a - b) * open;
    return b * (1 + back * u ** 3);
  });
  return level(cavern(afar(s), SCREAMED), 0.9);
};

/** The rotors' slaps laid round the loop, so its ends join of themselves; the wash they beat; the turbine far under. */
const engine = (): Float32Array => {
  const { secs, chop, blades, blow, edge, crack, flam, other, uneven, wash, turbine } = ENGINE;
  const n = secs * RATE;
  const out = noise({ secs, peak: 1, bands: wash.map(([hz, q, share]) => [hz, q, share, 0]) }, 328);
  const long = Math.round(0.2 * RATE);
  const rand = mulberry(332);
  const band = bandpass(RATE);
  // One slap: 1 ms to its top.
  let phase = 0;
  const slap = Float32Array.from({ length: long }, (_, i) => {
    const t = i / RATE;
    phase += (blow.to + (blow.from - blow.to) * Math.exp(-t / blow.drop)) / RATE;
    const body = Math.sin(TAU * phase) * Math.exp(-t / blow.dies);
    const bright = edge.reduce(
      (y, [hz, dies, share]) => y + share * Math.sin(TAU * hz * t) * Math.exp(-t / dies),
      0,
    );
    const torn = crack.share * band(rand(), crack.hz, crack.q) * Math.exp(-t / crack.dies);
    return (body + bright + torn) * Math.min(1, t / 0.001);
  });
  // The wash comes with the blade and goes before the next.
  for (let i = 0; i < n; i++) {
    const u = ((i / RATE) * chop) % 1;
    out[i] *= 0.12 + 0.38 * Math.exp(-3.5 * u) * Math.min(1, u / 0.06);
  }
  for (let k = 0; k < secs * chop; k++) {
    const [share, late] = uneven[k % blades];
    for (const [much, behind] of [
      [share, late],
      [other * uneven[(k + 2) % blades][0], late + flam],
    ]) {
      const from = Math.round((k / chop + behind) * RATE) + n;
      for (let i = 0; i < long; i++) {
        out[(from + i) % n] += much * slap[i];
      }
    }
  }
  return level(
    out.map((x, i) => {
      const w = (TAU * i) / RATE;
      const hum = turbine.reduce((y, [hz, share]) => y + share * Math.sin(w * hz), 0);
      return Math.tanh(ENGINE.drive * (x + hum));
    }),
    ENGINE.peak,
  );
};

/** The turbines' growl up to full power. */
const spin = (): Float32Array => {
  const { secs, up, off, from, to, partials, fall, air, peak } = SPIN;
  const rand = mulberry(330);
  const band = bandpass(RATE);
  let phase = 0;
  return level(
    Float32Array.from({ length: secs * RATE }, (_, i) => {
      const t = i / RATE;
      const u = Math.min(1, t / up);
      const hz = from * (to / from) ** (u * u * (3 - 2 * u));
      phase += hz / RATE;
      let y = air.share * band(rand(), air.times * hz, air.q);
      for (let k = 1; k <= partials; k++) {
        y += Math.sin(TAU * k * phase + k * k) / k ** fall;
      }
      return y * u ** 1.5 * Math.min(1, (secs - t) / off) ** 2;
    }),
    peak,
  );
};

/** How much of the flight's air is let through a pole: some 450 Hz. */
const DOWNWASH = 0.062;
const lift = (): Float32Array => {
  const n = Math.round(LIFT.at(-1)![0] * RATE);
  const rand = mulberry(331);
  const [one, two] = [bandpass(RATE), bandpass(RATE)];
  let k = 0;
  let [a, b] = [0, 0];
  return level(
    Float32Array.from({ length: n }, (_, i) => {
      const t = i / RATE;
      while (t >= LIFT[k + 1][0]) {
        k++;
      }
      const [[t0, hz0, v0], [t1, hz1, v1]] = [LIFT[k], LIFT[k + 1]];
      const u = (t - t0) / (t1 - t0);
      const e = u * u * (3 - 2 * u);
      const hz = hz0 * (hz1 / hz0) ** e;
      const x = rand();
      const y = (v0 + (v1 - v0) * e) * (one(x, hz, 0.6) + 0.45 * two(x, 2.4 * hz, 0.6));
      // Two poles of low-pass: no hiss in it.
      a += (y - a) * DOWNWASH;
      b += (a - b) * DOWNWASH;
      return b;
    }),
    0.9,
  );
};

/** One of the moves' sounds with the rock's answer, as loud at its peak. */
const answered = (id: number, room: Room) => () => cavern(render(id), room);

/** The way out blown, the cliffs' answer let go to nothing. */
const blownDown = (): Float32Array => {
  const end = LASTS.secs * RATE;
  const s = cavern(rockfall(), OUTSIDE).subarray(0, end);
  return level(
    s.map((x, i) => x * Math.min(1, (end - i) / (LASTS.fades * RATE)) ** 2),
    0.95,
  );
};

const MAKE: Record<number, () => Float32Array> = {
  [SOUND.CAVES_WARN]: () =>
    level(cavern(sum(forge(WARN.hiss, 309), render(0, [WARN.throat])), NEAR), 0.95),
  [SOUND.CAVES_CLAWS]: () => voiced(CLAWS, NEAR, 0.7),
  [SOUND.CAVES_GRIT]: () => voiced(GRIT, NEAR, 0.6),
  [SOUND.CAVES_RATTLE]: () => cavern(leapCry(RATTLE), HALL),
  [SOUND.CAVES_DRIP]: () => voiced(DRIP, HALL, 0.6),
  [SOUND.CAVES_PLINK]: () => voiced(PLINK, HALL, 0.6),
  [SOUND.CAVES_WIND]: () => noise(WIND, 315),
  [SOUND.CAVES_STREAM]: stream,
  [SOUND.CAVES_FALL]: () => noise(FALL, 318),
  [SOUND.CAVES_INSECTS]: insects,
  [SOUND.CAVES_BIRD]: () => sung(BIRD),
  [SOUND.CAVES_CHIRP]: () => sung(CHIRP),
  [SOUND.CAVES_SHOT]: () => level(cavern(afar(render(SOUND.LASER)), CHASM), 0.8),
  [SOUND.CAVES_LEAP]: () => level(cavern(afar(leapCry()), CHASM), 0.8),
  [SOUND.CAVES_YELL]: () => level(cavern(afar(scream(YELL)), CHASM), 0.8),
  [SOUND.CAVES_SCREAM]: muffled,
  [SOUND.CAVES_THUD]: () => voiced(THUD, CHASM, 0.8),
  [SOUND.CAVES_GURGLE]: () => cavern(leapCry(GURGLE), HALL),
  [SOUND.CAVES_CLATTER]: () => voiced(CLATTER, CHASM, 0.7),
  [SOUND.CAVES_ENGINE]: engine,
  [SOUND.CAVES_RAMP]: () => level(render(0, [RAMP]), 0.9),
  [SOUND.CAVES_SPIN]: spin,
  [SOUND.CAVES_LIFT]: lift,
  [SOUND.CAVES_LAND]: () => level(render(0, [LAND]), 0.9),
  [SOUND.CAVES_ROCKFALL]: blownDown,
  [SOUND.CAVES_STEP]: answered(SOUND.STEP, STEPS_NEAR),
  [SOUND.CAVES_STEP_HALL]: answered(SOUND.STEP, STEPS_HALL),
  [SOUND.CAVES_WADE]: answered(SOUND.WADE, STEPS_NEAR),
  [SOUND.CAVES_WADE_HALL]: answered(SOUND.WADE, STEPS_HALL),
  [SOUND.CAVES_JUMP]: answered(SOUND.JUMP, STEPS_NEAR),
  [SOUND.CAVES_JUMP_HALL]: answered(SOUND.JUMP, STEPS_HALL),
  [SOUND.CAVES_DOUBLE]: answered(SOUND.DOUBLE, STEPS_NEAR),
  [SOUND.CAVES_DOUBLE_HALL]: answered(SOUND.DOUBLE, STEPS_HALL),
  [SOUND.CAVES_FEET]: answered(SOUND.LAND, STEPS_NEAR),
  [SOUND.CAVES_FEET_HALL]: answered(SOUND.LAND, STEPS_HALL),
};

/** The caves' sounds. */
export const CAVES_SOUNDS = Object.keys(MAKE).map(Number);
export const cavesSamples = (id: number): Float32Array => MAKE[id]();
