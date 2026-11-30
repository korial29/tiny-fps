import { mulberry } from './synth';
import type { Voice } from './synth';
import { MUSIC_RATE } from './music';
import { seam } from './voices';
import { FIRES as BURNING, FRAME, ZED } from '../../shared/beach';
import { FRAME as BODY, LEVEL, MID, SERAPH } from '../../shared/seraph';

/**
 * A map's ambience, played by audio.ts round the listener: beds that loop, each as loud as where
 * he stands makes it, and a cry now and then from afar.
 */
export interface Air {
  /** The beds: mono loops at MUSIC_RATE whose end joins their start. */
  beds: (() => Float32Array)[];
  /** Each bed's volume, 0 to 1, for a listener at `eye` at `t` seconds, written into `out`. */
  mix(eye: readonly number[], t: number, out: number[]): void;
  /** The cry's voices, and where one comes from, given two numbers drawn in [0, 1). */
  cry: Voice[];
  from(u: number, v: number): [number, number, number];
}

/** Brings the loudest sample of `s` to `peak`. */
export const level = (s: Float32Array, peak: number) => {
  let most = 0;
  for (let i = 0; i < s.length; i++) {
    most = Math.max(most, Math.abs(s[i]));
  }
  for (let i = 0; i < s.length; i++) {
    s[i] *= peak / most;
  }
  return s;
};

/**
 * The surf, twelve seconds: under the far sea's rumble, two waves a loop and three weaker ones
 * between them. Each swells, breaks (the noise opens up: its low-pass rises with the wave) and
 * draws back down the sand as a long hiss. Every envelope is a whole number of periods a loop and
 * the filters run a quarter of it unheard first, so the end joins the start.
 */
export const surf = (): Float32Array => {
  const n = 12 * MUSIC_RATE;
  const out = new Float32Array(n);
  const rand = mulberry(7);
  let [low, mid] = [0, 0];
  for (let i = -n / 4; i < n; i++) {
    let [k, body, hiss] = [0.03, 1, 0];
    for (let w = 0; w < 2; w++) {
      const p = ((i / n) * (2 + w) + 0.4 * w + 4) % 1;
      const e = p < 0.3 ? (p / 0.3) ** 3 : Math.exp((0.3 - p) * 9);
      k += 0.1 * e * (1 - 0.5 * w);
      body += 2 * e * (1 - 0.5 * w);
      hiss += p > 0.3 ? Math.sin((Math.PI * (p - 0.3)) / 0.7) ** 2 * (0.16 - 0.07 * w) : 0;
    }
    const x = rand();
    low += (x - low) * k;
    mid += (x - mid) * 0.4;
    if (i >= 0) {
      out[i] = low * body + (x - mid) * hiss;
    }
  }
  return level(out, 0.8);
};

/**
 * A steady noise that loops, `secs` long: what is left of white noise between two one-pole
 * low-passes (`k0` 0: all that is under `k1`), and `pops` crackles a second, each a click a
 * millisecond long. The wind in the palms is a band of it, the fire a rumble that crackles.
 */
export const hush = (
  seed: number,
  secs: number,
  peak: number,
  k0: number,
  k1: number,
  pops = 0,
) => {
  const out = new Float32Array(secs * MUSIC_RATE);
  const rand = mulberry(seed);
  let [a, b, pop] = [0, 0, 0];
  for (let i = 0; i < out.length; i++) {
    const x = rand();
    a += (x - a) * k0;
    b += (x - b) * k1;
    pop = Math.abs(rand()) < pops / MUSIC_RATE ? rand() : pop * 0.75;
    out[i] = b - a + pop * 0.3;
  }
  return level(seam(out, MUSIC_RATE / 5), peak);
};
export const breeze = (): Float32Array => hush(11, 7, 0.3, 0.06, 0.5);
export const blaze = (): Float32Array => hush(13, 5, 0.5, 0, 0.03, 16);

/**
 * The forest's insects, six seconds: three cicadas, each a high sine that trills and comes and
 * goes. Every frequency is a whole number of periods a loop: its end joins its start.
 */
export const chirr = (): Float32Array =>
  Float32Array.from({ length: 6 * MUSIC_RATE }, (_, i) => {
    const w = (2 * Math.PI * i) / MUSIC_RATE;
    let x = 0;
    for (let c = 0; c < 3; c++) {
      x +=
        Math.sin(w * (4300 + 800 * c)) *
        (0.5 + 0.5 * Math.sin(w * (23 + 7 * c))) ** 4 *
        (0.5 + 0.5 * Math.sin((w * (c + 1)) / 6 + 2 * c)) ** 2;
    }
    return x * 0.12;
  });

/** Where something burns on Landfall (x, z): by the four torn engines and on the frames fallen in the gaps. */
export const FIRES = BURNING.map(([x, , z]) => [x, z]);

/** The surf's share of the world's bus at the waterline: half (-6 dB), the sea drowned the game (the user, 2026-11-27). */
export const SURF = 0.5;

/**
 * Landfall's ambience: the surf, loudest at the waterline; the wind in the palms, in gusts with
 * still spells between them, a whisper among the trees; the insects, rising toward them; a fire's crackle within some 25 m of one; and a gull
 * calling over the lagoon.
 */
export const LANDFALL: Air = {
  beds: [surf, breeze, chirr, blaze],
  mix([x, , z], t, out) {
    const wood = Math.min(Math.max((x - 50) / 40, 0), 1);
    let d = 1e9;
    for (let i = 0; i < FIRES.length; i++) {
      d = Math.min(d, Math.hypot(x - FIRES[i][0], z - FIRES[i][1]));
    }
    out[0] = SURF * (0.2 + 0.8 / (1 + ((x - FRAME.shore) / 14) ** 2));
    // The wind comes in gusts with silence between them, and only a whisper of it among the
    // trees: its steady hiss droned on there (the user, 2026-11-30). The two sines' product is
    // below zero about half the time: the wind is still then.
    const gust = Math.max(Math.sin(t * 0.31) * Math.sin(t * 0.13 + 1), 0);
    out[1] = (0.25 - 0.2 * wood) * Math.sqrt(gust);
    out[2] = 0.5 * wood * wood;
    out[3] = Math.max(1 - d / 28, 0) ** 2;
  },
  // Four mews, each a saw that jumps up a fourth and falls, the next a little higher.
  cry: [0, 1, 2, 3].map((i): Voice => [
    1,
    950 + 60 * i,
    -1.6,
    0.03,
    0.04,
    0.2,
    0.25,
    0.35,
    0.03,
    1.33,
    0.4,
    i * 0.3,
  ]),
  from: (u, v) => [FRAME.shore - 50 * u, 16 + 12 * u, ZED * v],
};

/**
 * The wind round the seraph, ten seconds: a broad band of noise, and over it a whistle (a narrow
 * resonance whose pitch wanders between some 400 and 900 Hz) that swells three times a loop. The
 * wanderings are whole numbers of periods a loop, so the two ends seam() joins sound alike.
 */
export const gale = (): Float32Array => {
  const [n, x] = [10 * MUSIC_RATE, MUSIC_RATE / 5];
  const s = new Float32Array(n + x);
  const rand = mulberry(19);
  let [a, b, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < s.length; i++) {
    const p = (2 * Math.PI * i) / n;
    const white = rand();
    a += (white - a) * 0.04;
    b += (white - b) * 0.35;
    const hz = 640 + 180 * Math.sin(2 * p) + 80 * Math.sin(5 * p + 1);
    const y = 0.03 * white + 1.97 * Math.cos((2 * Math.PI * hz) / MUSIC_RATE) * y1 - 0.9702 * y2;
    [y1, y2] = [y, y1];
    s[i] = b - a + y * (0.11 + 0.07 * Math.sin(3 * p + 2));
  }
  return level(seam(s, x), 0.3);
};

/** The choir's chord, Hz: D4, A4, D5 and the minor third over it, F5, which comes and goes. */
export const CHORD = [293.66, 440, 587.33, 698.46];
/** The choir's loop, seconds: every pitch, beat, vibrato and swell is a whole number of periods of it. */
const HYMN = 12;

/**
 * Adds one singer to `out`: a period of `gains.length` harmonics of `hz` in a table, read with a
 * vibrato of `wob` Hz and a swell of `k` periods a loop. The phase and the level are worked out
 * every 60 samples (a whole number of times a loop) and run straight between: the render must not
 * hold the first frame of a match.
 */
const sing = (out: Float32Array, hz: number, gains: number[], wob: number, k: number) => {
  const table = new Float32Array(1025);
  for (let j = 0; j <= 1024; j++) {
    for (let h = 0; h < gains.length; h++) {
      table[j] += gains[h] * Math.sin((Math.PI * (h + 1) * j) / 512);
    }
  }
  /** The phase at sample `i`, in periods (from 1: the vibrato never takes it under 0), and the level there. */
  const turn = (i: number) =>
    1 +
    (i / MUSIC_RATE) * hz +
    ((0.003 * hz) / wob / (2 * Math.PI)) * Math.sin((2 * Math.PI * i * wob) / MUSIC_RATE + k);
  const loud = (i: number) => 0.55 + 0.45 * Math.sin((2 * Math.PI * i * k) / out.length + 2 * k);
  for (let i = 0; i < out.length; i += 60) {
    const [p, g] = [turn(i), loud(i)];
    const [dp, dg] = [(turn(i + 60) - p) / 60, (loud(i + 60) - g) / 60];
    for (let j = 0; j < 60; j++) {
      const q = ((p + j * dp) % 1) * 1024;
      const m = q | 0;
      out[i + j] += (table[m] + (table[m + 1] - table[m]) * (q - m)) * (g + j * dg);
    }
  }
};

/**
 * A choir far overhead, twelve seconds, without words: each note of CHORD sung by two voices a
 * fraction of a hertz apart (they beat slowly, as many singers do), their harmonics weighed by the
 * formants of an open "ah" (some 650, 1150 and 2800 Hz). Every frequency is a whole number of
 * periods a loop: its end joins its start.
 */
export const choir = (): Float32Array => {
  const out = new Float32Array(HYMN * MUSIC_RATE);
  CHORD.forEach((note, v) => {
    for (let twin = 0; twin < 2; twin++) {
      const hz = (Math.round(note * HYMN) + twin * (v + 2)) / HYMN;
      const gains = Array.from({ length: 8 }, (_, h) => {
        const f = hz * (h + 1);
        return (
          (Math.exp(-(((f - 650) / 300) ** 2)) +
            0.45 * Math.exp(-(((f - 1150) / 350) ** 2)) +
            0.12 * Math.exp(-(((f - 2800) / 500) ** 2)) +
            0.3 / (h + 1)) *
          (v == 3 ? 0.6 : 1)
        );
      });
      sing(out, hz, gains, (60 + 4 * v + twin) / HYMN, v + 1 + twin);
    }
  });
  return level(out, 0.4);
};

/**
 * Hell's rumble, ten seconds: noise under some 70 Hz with the hiss taken off it, heaving three
 * times a loop.
 */
export const abyss = (): Float32Array => {
  const [n, x] = [10 * MUSIC_RATE, MUSIC_RATE / 5];
  const s = new Float32Array(n + x);
  const rand = mulberry(17);
  let [a, b] = [0, 0];
  for (let i = 0; i < s.length; i++) {
    a += (rand() - a) * 0.02;
    b += (a - b) * 0.15;
    s[i] = b * (1 + 0.4 * Math.sin((6 * Math.PI * i) / n));
  }
  return level(seam(s, x), 0.5);
};

/** Where embers rise on Seraphfall (x, y, z): the geysers of the Chains route, in both halves. */
export const PYRES = (SERAPH.fires ?? []).map(([x, y, z]) => [x, y, z]);
/** The middle of the halo's ring (x): the choir is clearest under it. */
const RING = (BODY.head + BODY.crown) / 2;

/**
 * Seraphfall's ambience, mixed by the listener's height: the wind and the choir grow from the
 * Chains route (`up` 0) to the halo (`up` 1), the choir clearest near the ring; Hell's rumble and
 * the crackle of its fires grow going down, and roar in a fall toward the kill floor; the embers
 * crackle within some 24 m of a geyser. Now and then one of the great chains groans.
 */
export const SERAPHFALL: Air = {
  beds: [gale, choir, abyss, blaze],
  mix([x, y, z], t, out) {
    const up = Math.min(Math.max((y - LEVEL.low) / (LEVEL.halo - LEVEL.low), 0), 1);
    const down = (1 - up) ** 3;
    const fall = Math.min(Math.max((LEVEL.low - y) / (LEVEL.low - LEVEL.hell), 0), 1);
    let d = 1e9;
    for (let i = 0; i < PYRES.length; i++) {
      d = Math.min(d, Math.hypot(x - PYRES[i][0], y - PYRES[i][1], z - PYRES[i][2]));
    }
    // The wind never drops this high: it swells and eases, between 0.4 and 1 of its level.
    const gust = 0.7 + 0.3 * Math.sin(t * 0.23) * Math.sin(t * 0.09 + 1);
    out[0] = (0.05 + 0.25 * up) * gust;
    out[1] = 0.02 + 0.28 * up * up * (0.4 + 0.6 / (1 + (Math.hypot(x - RING, z - MID) / 45) ** 2));
    out[2] = 0.08 + 0.42 * down + 0.5 * fall;
    out[3] = Math.min(Math.max(1 - d / 24, 0) ** 2 + 0.15 * down + 0.3 * fall, 1);
  },
  // A chain takes the weight: two low saws that slide apart, muffled, the iron ringing over them
  // on two partials that are no harmonics of one another, and the creak of a link that slips.
  cry: [
    [1, 46, 0.1, 0.5, 0.7, 1.3, 0.015, 0.07, 0, 1, 0.5],
    [1, 69.5, -0.08, 0.7, 0.5, 1.5, 0.02, 0.05, 0, 1, 0.4, 0.3],
    [2, 311, -0.04, 0.4, 0.4, 1.8, 0.003, 1, 0, 1, 0.1, 0.5],
    [2, 463, -0.03, 0.6, 0.2, 1.6, 0.003, 1, 0, 1, 0.06, 0.7],
    [0, 9, 0.9, 0.2, 0.5, 0.7, 0, 0.25, 0, 1, 0.07, 1.1],
  ],
  // Somewhere along the chains that rise to Heaven, over the body.
  from: (u, v) => [10 + 60 * u, LEVEL.halo + 4, 30 + 140 * v],
};

/** The ambience of each map by its key; the others have none. */
export const AIRS: Record<string, Air> = { landfall: LANDFALL, seraphfall: SERAPHFALL };
