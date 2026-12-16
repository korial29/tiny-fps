// The conquest's 8-bit themes (the user, 2026-12-16) are written as data: a few channels of a
// console's sound chip, each a line of a score read sixteenth by sixteenth. This plays a Song into
// samples, with the maps' tools (chip() and finish() in music.ts, held() and drum() in score.ts).
import { chip, finish, hz, key, MUSIC_RATE } from '../music';
import { drum, held } from '../songs/score';

/** How a channel sounds: one of the chip's waves and its envelope, echo and pitch touches. */
export interface Tone {
  /** 0 a pulse of duty `duty`, 1 the triangle, 2 the noise (tapped at `duty`). */
  wave: number;
  duty?: number;
  vol: number;
  /** Sixteenths for the volume to fall to `rest` of it, in the chip's sixteen steps. */
  fall?: number;
  rest?: number;
  /** Sixteenths cut off the end of each held note: 0.3 a slight gap between notes. */
  gate?: number;
  /** Echoes after the note, `gap` sixteenths apart, each `decay` of the one before. */
  echo?: number;
  gap?: number;
  decay?: number;
  /** A slow vibrato's depth, as a share of the pitch, rising over the note's first beat. */
  vib?: number;
  /** Semitones below the note it starts at and slides up from in about 30 ms: a brass attack. */
  bend?: number;
  /** A drum's drop: the note starts this share higher and falls to its pitch (a tom). */
  drop?: number;
  /** Cents the channel is detuned by: beside its twin, a beating chorus. */
  cents?: number;
  /** The volume of each bar, a digit (9 full, 0 silent), read in a loop. */
  bars?: string;
}

/** A melodic line: held() in score.ts reads it (a letter a note from C4 at a), `shift` semitones moved. */
export interface Part extends Tone {
  score: string;
  shift?: number;
}

/**
 * A line played on the chords: a digit is a note of the chord (its index past the root; past the
 * last note, again an octave up), R the root, r an octave up, o down, 5 its fifth, 4 its fourth,
 * 3 its minor third, M its major third, b its minor seventh; '.' holds, '-' rests. Read in a loop.
 */
export interface Comp extends Tone {
  pattern: string;
  shift?: number;
}

/** Each sixteenth's drum (drum() in score.ts, and z a roll: two snares a sixteenth), in a loop. */
export interface Kit {
  score: string;
  vol?: number;
  bars?: string;
}

export interface Song {
  bpm: number;
  /** Its length in sixteenths: a loop, or a sting whose last bars are its silent tail. */
  steps: number;
  /** The chords: `changes` a key into `table` every `per` sixteenths (looped), the root first. */
  changes?: string;
  per?: number;
  table?: Readonly<Record<string, readonly number[]>>;
  parts?: readonly Part[];
  comps?: readonly Comp[];
  kits?: readonly Kit[];
  /** A soft wind of noise over everything, at this volume, swelling over each `breath` bars. */
  wind?: number;
  breath?: number;
}

/** A sixteenth in samples at `bpm`: whole for the tempos the themes use (MUSIC_RATE * 15 / bpm). */
export const sixteenth = (bpm: number) => (MUSIC_RATE * 15) / bpm;

/** The root offsets of a chord line's letters. */
const OFFSET: Readonly<Record<string, number>> = {
  R: 0,
  r: 12,
  o: -12,
  5: 7,
  4: 5,
  3: 3,
  M: 4,
  b: 10,
};

/** The steps the note at `s` of a chord line lasts, 0 when none starts there ('.' holds, '-' rests). */
export const span = (line: string, s: number): number => {
  const c = line[s % line.length];
  if (c == '.' || c == '-') {
    return 0;
  }
  let k = 1;
  while (line[(s + k) % line.length] == '.') {
    k++;
  }
  return k;
};

/** A bar's volume from a Tone's `bars`: its digit over 9, full without one. */
const level = (bars: string | undefined, bar: number) => (bars ? +bars[bar % bars.length] / 9 : 1);

/** Plays the note `midi` of `k` sixteenths at sample `at` with the tone `t`, its echoes after it. */
const note = (
  mix: Float32Array,
  at: number,
  step: number,
  k: number,
  midi: number,
  t: Tone,
  gain: number,
) => {
  const f = hz(midi) * 2 ** ((t.cents ?? 0) / 1200);
  const vib = t.vib ?? 0;
  const bend = t.bend ?? 0;
  const drop = t.drop ?? 0;
  const glide = MUSIC_RATE / 32;
  const pitch = (j: number) =>
    f *
    (1 + vib * Math.sin(j / 700) * Math.min(1, j / step / 4)) *
    2 ** ((-bend * Math.max(0, 1 - j / glide)) / 12) *
    (1 + drop * 2 ** (-j / 500));
  const len = Math.max(1, (k - (t.gate ?? 0.3)) * step);
  const fall = (t.fall ?? k) * step;
  for (let e = 0; e <= (t.echo ?? 0); e++) {
    const vol = t.vol * gain * (t.decay ?? 0.4) ** e;
    chip(
      mix,
      at + e * (t.gap ?? 3) * step,
      len,
      pitch,
      t.wave,
      t.duty ?? 0.5,
      vol,
      fall,
      t.rest ?? 0,
    );
  }
};

/**
 * A soft wind of chip noise: its pitch and its volume (in sixteen steps) swell and ebb over each
 * `period` samples, which divides the song: the wind joins at the loop.
 */
const gust = (mix: Float32Array, vol: number, period: number) => {
  const air = new Float32Array(mix.length);
  const swell = (j: number) => 0.5 - 0.5 * Math.cos((2 * Math.PI * j) / period);
  chip(air, 0, air.length, j => 1200 + 2400 * swell(j), 2, 1, 1, 1, 1);
  for (let j = 0; j < air.length; j++) {
    mix[j] += vol * air[j] * (Math.round(16 * (0.25 + 0.75 * swell(j - (j & 255)))) / 16);
  }
};

/**
 * Plays `song` into mono samples at MUSIC_RATE, deterministic, its peak at the maps' music's (the
 * tails of its last notes wrap onto its start: a loop joins, a sting leaves its tail silent).
 */
export const perform = (song: Song): Float32Array => {
  const step = sixteenth(song.bpm);
  const mix = new Float32Array(song.steps * step);
  const { changes = '', per = 16, table = {} } = song;
  for (let s = 0; s < song.steps; s++) {
    const at = s * step;
    const bar = s >> 4;
    for (const p of song.parts ?? []) {
      const k = held(p.score, s);
      const gain = level(p.bars, bar);
      if (k && gain) {
        note(mix, at, step, k, key(p.score, s % p.score.length) + (p.shift ?? 0), p, gain);
      }
    }
    const chord = changes && table[changes[Math.floor(s / per) % changes.length]];
    for (const c of chord ? (song.comps ?? []) : []) {
      const k = span(c.pattern, s);
      const gain = level(c.bars, bar);
      if (k && gain && chord) {
        const ch = c.pattern[s % c.pattern.length];
        const [root, ...notes] = chord;
        const i = +ch;
        const midi =
          ch in OFFSET
            ? root + OFFSET[ch]
            : notes[i % notes.length] + 12 * Math.floor(i / notes.length);
        note(mix, at, step, k, midi + (c.shift ?? 0), c, gain);
      }
    }
    for (const kit of song.kits ?? []) {
      const d = kit.score[s % kit.score.length];
      const vol = (kit.vol ?? 1) * level(kit.bars, bar);
      if (d == 'z') {
        const half = Math.round(step / 2);
        drum(mix, at, half, 's', vol * 0.8);
        drum(mix, at + half, half, 's', vol * 0.8);
      } else if (vol) {
        drum(mix, at, step, d, vol);
      }
    }
  }
  if (song.wind) {
    gust(mix, song.wind, (song.breath ?? 2) * 16 * step);
  }
  return finish(mix, new Float32Array(mix.length / 2));
};
