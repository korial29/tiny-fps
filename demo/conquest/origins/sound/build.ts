// The faction pick's sounds as samples: pure, no Web Audio. A trip is the whole animation in one
// sound, its loudness and pitch read off the timeline as it goes. Each builder is a generator that
// stops every SLICE of sound, so that the page draws between two slices.
import { bandpass } from '../../../../src/client/sfx/bandpass';
import { mulberry } from '../../../../src/client/sfx/synth';
import { END, REWIND } from '../data';
import { shotAt } from '../timeline';
import { AIR, BACK, PEAK, RUMBLE, SETTLE, SLICE, SLIDE, SOUND_RATE, TAIL, TICK } from './data';

/** The samples between two looks at the timeline; it is straight between them. */
const HOP = 64;
/** The seconds a speed is measured over. */
const DT = 0.01;

/** A sound being built: its channels once done. */
export type Building = Generator<undefined, Float32Array[]>;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How far the picked emblem has slid, 0 to 1. */
const slid = (t: number) => {
  const x = (s: number) => shotAt(s, 0).emblems[0].x;
  return (x(t) - x(0)) / (x(END) - x(0));
};
const climbed = (t: number) => shotAt(t, 0).climb;

/** The speed of `f` at `t`, as a share of its fastest. */
const pace = (f: (t: number) => number) => {
  const raw = (t: number) => (f(t + DT) - f(t - DT)) / (2 * DT);
  let top = 0;
  for (let t = 0; t < END; t += DT) {
    top = Math.max(top, raw(t));
  }
  return (t: number) => Math.max(0, raw(t) / top);
};

/** The speeds of the climb and of the slide at the animation's second `t`, 0 to 1. */
export const climbPace = pace(climbed);
export const slidePace = pace(slid);

/** The second the world comes to rest. */
export const restAt = (): number => {
  let t = 0;
  while (t < END && climbed(t) < SETTLE.climb) {
    t += DT;
  }
  return t;
};

/** A sine falling from `hz` to `to`, `t` seconds after it starts: its phase in radians. */
const fallen = (o: { hz: number; to: number; fall: number }, t: number) =>
  2 * Math.PI * (o.to * t + (o.hz - o.to) * o.fall * (1 - Math.exp(-t / o.fall)));

const peakOf = (channels: readonly Float32Array[]) =>
  channels.reduce((m, c) => c.reduce((n, v) => Math.max(n, Math.abs(v)), m), 0);

/** Lays the climb's and the slide's layers, the timeline read at `when(seconds of sound)`. */
function* lay(seconds: number, when: (s: number) => number, seed: number): Building {
  const n = Math.round(seconds * SOUND_RATE);
  const [left, right] = [new Float32Array(n), new Float32Array(n)];
  const rand = mulberry(seed);
  // The air and the stone go through their band twice: dark, no hiss.
  const [airL, airL2, airR, airR2, low, stone, stone2] = Array.from({ length: 7 }, () =>
    bandpass(SOUND_RATE),
  );
  const at = (i: number) => {
    const t = when(i / SOUND_RATE);
    const v = climbPace(t);
    return { v, s: slidePace(t), rise: mix(v, climbed(t), AIR.height) };
  };
  let [beat, wander, grain, grip] = [0, 1, 0, 1];
  let next = at(0);
  for (let from = 0; from < n; from += HOP) {
    if (from % (HOP * SLICE) == 0) {
      yield;
    }
    const now = next;
    next = at(from + HOP);
    // The flutter's rate drifts at each look: no machine.
    wander += (1 + RUMBLE.uneven * 4 * rand() - wander) * 0.02;
    for (let i = from; i < Math.min(n, from + HOP); i++) {
      const k = (i - from) / HOP;
      const v = mix(now.v, next.v, k);
      const s = mix(now.s, next.s, k);
      let [l, r] = [0, 0];
      if (v > 0) {
        beat += (mix(RUMBLE.beat[0], RUMBLE.beat[1], v) * wander) / SOUND_RATE;
        const dip = 0.5 - 0.5 * Math.cos(2 * Math.PI * beat);
        const hz = AIR.hz * 2 ** (AIR.octaves * mix(now.rise, next.rise, k));
        const air = AIR.amp * v ** AIR.curve * (1 - RUMBLE.depth * RUMBLE.air * dip);
        const rumble =
          low(rand(), mix(RUMBLE.hz[0], RUMBLE.hz[1], v), RUMBLE.q) *
          RUMBLE.amp *
          v ** RUMBLE.curve *
          (1 - RUMBLE.depth * dip);
        l = airL2(airL(rand(), hz, AIR.q), hz, AIR.q) * air + rumble;
        r = airR2(airR(rand(), hz, AIR.q), hz, AIR.q) * air + rumble;
      }
      if (s > 0) {
        // Each catch grips by its own strength, then lets go.
        grain += (SLIDE.grain * (0.3 + 0.7 * s)) / SOUND_RATE;
        if (grain >= 1) {
          grain -= 1;
          grip = 0.6 + 0.4 * rand();
        }
        const catches = 1 - SLIDE.depth * (1 - grip * Math.sin(Math.PI * grain) ** 2);
        const hz = mix(SLIDE.hz[0], SLIDE.hz[1], s);
        const drag =
          stone2(stone(rand(), hz, SLIDE.q), hz, SLIDE.q) * SLIDE.amp * s ** SLIDE.curve * catches;
        l += drag;
        r += drag;
      }
      left[i] = l;
      right[i] = r;
    }
  }
  return [left, right];
}

/** Scales to `peak`, and fades the last samples out: no sound ends on a click. */
const finish = (channels: Float32Array[], peak: number, tail: number) => {
  const k = peak / (peakOf(channels) || 1);
  const last = Math.round(tail * SOUND_RATE);
  for (const c of channels) {
    for (let i = 0; i < c.length; i++) {
      c[i] *= k * Math.min(1, (c.length - 1 - i) / last);
    }
  }
  return channels;
};

/** Adds `f(seconds since at)` to the channels from the second `at`, for `seconds`. */
const add = (
  channels: readonly Float32Array[],
  at: number,
  seconds: number,
  f: (t: number) => number,
) => {
  const from = Math.round(at * SOUND_RATE);
  const to = Math.min(channels[0].length, from + Math.round(seconds * SOUND_RATE));
  for (let i = from; i < to; i++) {
    const x = f((i - from) / SOUND_RATE);
    for (const c of channels) {
      c[i] += x;
    }
  }
};

/** The way to the world, left and right: the emblem's slide, the climb, the world at rest. */
export function* buildUp(): Building {
  const out = yield* lay(END, s => s, 1);
  const { knock } = SLIDE;
  add(
    out,
    0,
    10 * knock.decay,
    t =>
      Math.sin(fallen(knock, t)) * Math.exp(-t / knock.decay) * knock.amp * Math.min(1, t / 0.003),
  );
  add(
    out,
    restAt(),
    END,
    t =>
      Math.sin(fallen(SETTLE, t)) *
      SETTLE.amp *
      (1 - Math.exp(-t / SETTLE.attack)) *
      Math.exp(-t / SETTLE.decay),
  );
  yield;
  return finish(out, PEAK, TAIL);
}

/** The way back, REWIND times shorter: the view comes down, the emblem slides home. */
export function* buildDown(): Building {
  const out = yield* lay(END / REWIND, s => END - s * REWIND, 2);
  return finish(out, PEAK * BACK, TAIL / REWIND);
}

/** The tick on an emblem. */
// oxlint-disable-next-line require-yield -- short enough for one go, built like the others
export function* buildTick(): Building {
  const out = new Float32Array(Math.round(TICK.length * SOUND_RATE));
  const rand = mulberry(3);
  const band = bandpass(SOUND_RATE);
  const { body, grit } = TICK;
  add(
    [out],
    0,
    TICK.length,
    t =>
      (Math.sin(fallen(body, t)) * Math.exp(-t / body.decay) * body.amp +
        band(rand(), grit.hz, grit.q) * Math.exp(-t / grit.decay) * grit.amp) *
      Math.min(1, t / 0.001),
  );
  return finish([out], TICK.peak, 0.01);
}

/** Builds a sound in one go: the tests and the tools. */
export const whole = (b: Building): Float32Array[] => {
  for (;;) {
    const r = b.next();
    if (r.done) {
      return r.value;
    }
  }
};
