// The way out of the gorge buried, rendered (data.ts): bursts of dulled noise, nothing that rings. No DOM, no Web Audio.
import { level } from '../../air';
import { bandpass } from '../../bandpass';
import { glued } from '../../glue';
import { RATE, mulberry } from '../../synth';
import { BLOCK, BURIED, FALL, LASTS, ROCKS, THINS } from './data';
import type { Rock, Rockfall } from './data';

/** Flat enough to have no pitch. */
const WIDE = 0.5;
/** The lows no speaker gives, Hz. */
const UNHEARD = 70;
const TAU = 2 * Math.PI;

/** Noise dulled over `hz`, twice, its unheard lows gone. */
const dulled = (rand: () => number, hz: number) => {
  const [k, f] = [1 - Math.exp((-TAU * hz) / RATE), 1 - Math.exp((-TAU * UNHEARD) / RATE)];
  let [a, b, low] = [0, 0, 0];
  return () => {
    a += (rand() - a) * k;
    b += (a - b) * k;
    low += (b - low) * f;
    // As strong however dull.
    return ((b - low) * 0.9) / Math.sqrt(k);
  };
};

/** One block on the ground, laid into `out`: its edges touch down one after the other, each a thud, a push and a dry crack. */
const land = (out: Float32Array, [late, hz, vol]: Rock, { crack }: Rockfall, seed: number) => {
  const rand = mulberry(seed);
  const some = () => (rand() + 1) / 2;
  const dies = BLOCK.dies * Math.min(1.15, (150 / hz) ** 0.6);
  let at = 0;
  for (let e = 0; e < BLOCK.edges; e++) {
    const thud = dulled(rand, hz * (1 + 0.35 * rand()));
    const pass = bandpass(RATE);
    const [share, place] = [e ? 0.25 + 0.4 * some() : 1, crack.hz * 2 ** (0.6 * rand())];
    const push = BLOCK.push * Math.min(1.2, 150 / hz) * (1 + 0.25 * rand());
    const from = Math.round((late + at) * RATE);
    for (let i = 0; i < 7 * dies * RATE && from + i < out.length; i++) {
      const t = i / RATE;
      const u = t / push;
      // The ground gives once and comes back: a single swing, over before it is a note.
      const shove = BLOCK.shove * u * (2 - u) * Math.exp(1 - u) * (e ? 0.4 : 1);
      const snap = 3 * crack.share * pass(rand(), place, WIDE) * Math.exp(-t / crack.dies);
      const body = thud() * Math.min(1, t / 0.002) * Math.exp(-t / dies);
      out[from + i] += vol * share * (1.7 * body + 0.5 * shove + snap * Math.min(1, t / 0.0004));
    }
    at += (BLOCK.over / BLOCK.edges) * (0.4 + 1.2 * some());
  }
};

/** Grains thrown one by one through `hz`, `rate(t)` a second, each its own strength. */
const grains = (out: Float32Array, hz: number, rate: (t: number) => number, seed: number) => {
  const rand = mulberry(seed);
  const pass = bandpass(RATE);
  let [left, own] = [0, 0];
  for (let i = 0; i < out.length; i++) {
    if ((rand() + 1) / 2 < rate(i / RATE) / RATE) {
      left = own = rand() ** 3;
    }
    // Each a scrape of 2 ms, not a click.
    left *= 0.989;
    out[i] += pass(left ? rand() * Math.abs(left) : 0, hz * (1 + 0.4 * own), WIDE);
  }
};

/** What `make` lays in an empty sound, brought to `vol`, as loud over time as `heard`. */
const under = (
  n: number,
  vol: number,
  heard: (t: number) => number,
  make: (s: Float32Array) => void,
) => {
  const s = new Float32Array(n);
  make(s);
  return level(
    s.map((x, i) => x * heard(i / RATE)),
    vol,
  );
};

/** Of the dust: it rises as the blocks land, then thins out to nothing. */
const thins = (t: number) =>
  Math.min(1, Math.max(0, t - ROCKS) / (BURIED - ROCKS)) ** 1.5 *
  Math.max(0, 1 - Math.max(0, t - BURIED - 0.1) / THINS) ** 1.6;

export const rockfall = (fall: Rockfall = FALL): Float32Array => {
  const { big, blast, small, grind, dust } = fall;
  const n = Math.round(LASTS.secs * RATE);
  const out = new Float32Array(n);
  const rand = mulberry(394);
  const some = () => (rand() + 1) / 2;
  // The charge is under the rock: no crack in it.
  land(out, blast, { ...fall, crack: { ...fall.crack, share: 0.03 } }, 395);
  big.forEach((r, i) => land(out, r, fall, 400 + i));
  for (let k = 0; k < small.many; k++) {
    const u = some() ** 1.3;
    const hz = small.low * (small.high / small.low) ** some();
    const vol = small.vol * (0.3 + 0.7 * some()) * (1 - 0.6 * u);
    land(out, [small.from + (small.to - small.from) * u, hz, vol], fall, 420 + k);
  }
  for (let k = 0; k < dust.pebbles; k++) {
    const u = (k + some()) / dust.pebbles;
    const at = BURIED + 0.25 + (THINS - 0.5) * u;
    land(out, [at, 700 + 900 * some(), 0.09 * (1 - 0.6 * u) * (0.5 + some())], fall, 600 + k);
  }
  // It grinds while it slides, never evenly.
  const slides = mulberry(396);
  let [slide, wanted] = [0, 0];
  const beds = [
    under(
      n,
      grind.vol,
      t => {
        if (slides() > 1 - 24 / RATE) {
          wanted = ((slides() + 1) / 2) ** 2;
        }
        slide += (wanted - slide) * 0.002;
        return (
          slide *
          Math.min(1, Math.max(0, t - 0.25) / 0.15) *
          Math.max(0, 1 - Math.max(0, t - BURIED) / 0.6) ** 2
        );
      },
      s => grains(s, grind.hz, () => grind.grains, 397),
    ),
    under(n, dust.gravel, thins, s =>
      grains(s, 1500, t => dust.grains * (0.06 + thins(t) ** 1.5), 398),
    ),
    under(n, dust.air, thins, s => {
      const air = dulled(mulberry(399), dust.hz);
      s.forEach((_, i) => (s[i] = air()));
    }),
  ];
  beds.forEach(b => b.forEach((x, i) => (out[i] += x)));
  const end = LASTS.fades * RATE;
  return level(
    glued(level(out, 1), LASTS.glue).map((x, i) => x * Math.min(1, (n - i) / end) ** 2),
    LASTS.peak,
  );
};
