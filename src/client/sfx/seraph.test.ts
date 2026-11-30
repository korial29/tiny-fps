import { describe, expect, it } from 'vitest';
import { LEVEL, MID, SERAPH } from '../../shared/seraph';
import { abyss, AIRS, blaze, choir, CHORD, gale, PYRES } from './air';
import { dirge, KNELL, MUSIC_RATE, music, NAVE, SONGS } from './music';
import { render } from './render';
import { RATE } from './synth';

const peak = (s: Float32Array) => s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
const rms = (s: Float32Array, a = 0, b = s.length) =>
  Math.sqrt(s.subarray(a, b).reduce((sum, x) => sum + x * x, 0) / (b - a));
/** The share of the energy a one-pole low-pass at `hz` lets through. */
const under = (s: Float32Array, hz: number) => {
  const a = 1 - Math.exp((-2 * Math.PI * hz) / MUSIC_RATE);
  let [y, kept, all] = [0, 0, 0];
  for (const x of s) {
    y += (x - y) * a;
    kept += y * y;
    all += x * x;
  }
  return kept / all;
};
/** How much of `s` is a sine at `hz`: the size of its Fourier term over the signal's own. */
const tone = (s: Float32Array, hz: number) => {
  let [re, im] = [0, 0];
  for (let i = 0; i < s.length; i++) {
    re += s[i] * Math.cos((2 * Math.PI * hz * i) / MUSIC_RATE);
    im += s[i] * Math.sin((2 * Math.PI * hz * i) / MUSIC_RATE);
  }
  return (2 * Math.hypot(re, im)) / s.length / rms(s);
};

describe('Seraphfall’s ambience', () => {
  const air = AIRS.seraphfall;
  const BEDS = { gale, choir, abyss, blaze };
  const times: Record<string, number> = {};
  const made = Object.fromEntries(
    Object.entries(BEDS).map(([name, make]) => {
      // Best of two: the first run compiles.
      make();
      const t0 = performance.now();
      const s = make();
      times[name] = performance.now() - t0;
      return [name, s];
    }),
  );
  /** Each bed's volume for a listener whose eyes are at (x, y, z), at `t`. */
  const heard = (x: number, y: number, z: number, t = 3) => {
    const out: number[] = [];
    air.mix([x, y, z], t, out);
    return out;
  };
  const [WIND, CHOIR, RUMBLE, FIRE] = [0, 1, 2, 3];
  const EYE = 1.6;

  it('is the wind, the choir, Hell’s rumble and the embers’ fire', () => {
    expect(air.beds).toEqual([gale, choir, abyss, blaze]);
  });

  describe.each(Object.keys(BEDS))('%s', name => {
    const s = made[name];

    it('is deterministic, finite and within [-1, 1]: no clipping', () => {
      expect(
        Buffer.from(BEDS[name as keyof typeof BEDS]().buffer).equals(Buffer.from(s.buffer)),
      ).toBe(true);
      expect(s.every(Number.isFinite)).toBe(true);
      expect(peak(s)).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(peak(s)).toBeGreaterThan(0.2);
      // As loud as Landfall's beds, within a little: theirs run at 0.08 to 0.1.
      expect(rms(s)).toBeGreaterThan(0.06);
      expect(rms(s)).toBeLessThan(0.13);
    });

    it('lasts five to twelve seconds and renders fast', () => {
      expect(s.length / MUSIC_RATE).toBeGreaterThanOrEqual(4.8);
      expect(s.length / MUSIC_RATE).toBeLessThanOrEqual(12);
      expect(times[name]).toBeLessThan(300);
    });

    it('loops without a jump: the step from the end to the start is no bigger than any other', () => {
      let most = 0;
      for (let i = 1; i < s.length; i++) {
        most = Math.max(most, Math.abs(s[i] - s[i - 1]));
      }
      expect(Math.abs(s[0] - s[s.length - 1])).toBeLessThanOrEqual(most);
    });

    it('is as loud where it ends as where it starts: no step in the level at the loop', () => {
      const n = MUSIC_RATE / 4;
      const [head, tail] = [rms(s, 0, n), rms(s, s.length - n)];
      expect(head / tail).toBeGreaterThan(0.5);
      expect(head / tail).toBeLessThan(2);
    });
  });

  it('rumbles low from Hell and blows higher round the body', () => {
    expect(under(made.abyss, 200)).toBeGreaterThan(0.6);
    expect(under(made.gale, 200)).toBeLessThan(0.2);
    expect(under(made.choir, 200)).toBeLessThan(0.2);
  });

  it('sings its chord: each note stands out of the choir, and no note between them does', () => {
    for (const hz of CHORD) {
      // The pitch the loop holds a whole number of periods of, and its second harmonic.
      const f = Math.round(hz * 12) / 12;
      expect(tone(made.choir, f) + tone(made.choir, 2 * f)).toBeGreaterThan(0.08);
    }
    expect(tone(made.choir, 370)).toBeLessThan(0.01);
    expect(tone(made.gale, 440)).toBeLessThan(0.03);
  });

  it('holds its notes: the choir has no click, unlike the fire', () => {
    expect(peak(made.choir) / rms(made.choir)).toBeLessThan(5);
    expect(peak(made.blaze) / rms(made.blaze)).toBeGreaterThan(5);
  });

  it('raises the wind and the choir with the height, from the chains to the halo', () => {
    const at = [LEVEL.low, LEVEL.mid, LEVEL.high, LEVEL.halo].map(y => heard(68, y + EYE, MID));
    for (let i = 1; i < at.length; i++) {
      expect(at[i][WIND]).toBeGreaterThan(at[i - 1][WIND]);
      expect(at[i][CHOIR]).toBeGreaterThan(at[i - 1][CHOIR]);
    }
    expect(at[3][CHOIR]).toBeGreaterThan(5 * at[0][CHOIR]);
    expect(at[3][WIND]).toBeGreaterThan(3 * at[0][WIND]);
  });

  it('hears the choir clearest under the halo: less at a wing tip at the same height', () => {
    const [ring, tip] = [heard(68, LEVEL.high, MID), heard(40, LEVEL.high, 184)];
    expect(ring[CHOIR]).toBeGreaterThan(1.5 * tip[CHOIR]);
    expect(tip[CHOIR]).toBeGreaterThan(0);
  });

  it('raises the rumble going down, and roars in a fall toward the kill floor', () => {
    const at = [LEVEL.halo, LEVEL.high, LEVEL.mid, LEVEL.low, -15, LEVEL.hell].map(y =>
      heard(10, y + EYE, 60),
    );
    for (let i = 1; i < at.length; i++) {
      expect(at[i][RUMBLE]).toBeGreaterThan(at[i - 1][RUMBLE]);
    }
    expect(at[3][RUMBLE]).toBeGreaterThan(3 * at[1][RUMBLE]);
    expect(at[5][RUMBLE]).toBeGreaterThan(0.9);
    // Far from any geyser the fire is only what rises from below.
    expect(at[0][FIRE]).toBe(0);
    expect(at[3][FIRE]).toBeGreaterThan(0.1);
    expect(at[3][FIRE]).toBeLessThan(0.3);
    expect(at[5][FIRE]).toBeGreaterThan(at[3][FIRE]);
  });

  it('crackles by each geyser of embers, in both halves, and not on the Ribs route above them', () => {
    expect(PYRES).toHaveLength(SERAPH.fires!.length);
    expect(PYRES).toHaveLength(4);
    for (const [x, y, z] of PYRES) {
      expect(heard(x + 1, y + EYE, z)[FIRE]).toBeGreaterThan(0.8);
      expect(heard(x, LEVEL.mid + EYE, z)[FIRE]).toBeLessThan(0.15);
    }
    expect(PYRES.map(p => p[2]).sort()).toEqual(PYRES.map(p => 2 * MID - p[2]).sort());
  });

  it('is never louder than Landfall’s air where a runner stands, and the same in both halves', () => {
    for (let t = 0; t < 120; t += 7) {
      for (const [x, y, z] of [
        [40, LEVEL.perch, 184],
        [44, LEVEL.high, MID],
        [40, LEVEL.mid, 115],
        [68, LEVEL.halo, 110],
        [40, LEVEL.low, 120],
      ]) {
        const out = heard(x, y + EYE, z, t);
        expect(out).toEqual(heard(x, y + EYE, 2 * MID - z, t));
        expect(out.every(v => v >= 0 && v <= 1)).toBe(true);
        expect(out[WIND]).toBeLessThanOrEqual(0.3);
        expect(out[CHOIR]).toBeLessThanOrEqual(0.3);
        expect(out[RUMBLE]).toBeLessThanOrEqual(0.5);
      }
    }
  });

  it('keeps the wind up: it swells and eases, and never stops', () => {
    const gusts = Array.from({ length: 200 }, (_, t) => heard(68, LEVEL.halo + EYE, MID, t)[WIND]);
    expect(Math.min(...gusts)).toBeGreaterThan(0.1);
    expect(Math.max(...gusts) / Math.min(...gusts)).toBeGreaterThan(1.5);
  });

  it('stays within 0 and 1 wherever a body can be, and writes into the array it is given', () => {
    const out = [9, 9, 9, 9];
    for (const y of [-200, LEVEL.hell, -6, 0, 16, 31, 60, 500]) {
      for (const [x, z] of [
        [26.5, 131],
        [0, 0],
        [80, 200],
        [68, 100],
      ]) {
        air.mix([x, y, z], 11, out);
        expect(out).toHaveLength(4);
        expect(out.every(v => v >= 0 && v <= 1)).toBe(true);
      }
    }
  });

  it('gives a chain a groan of three seconds, low, clean at both ends, from over the body', () => {
    const s = render(0, [air.cry]);
    expect(s.length / RATE).toBeGreaterThan(2.5);
    expect(s.length / RATE).toBeLessThan(3.5);
    expect(s.every(Number.isFinite)).toBe(true);
    expect(peak(s)).toBeGreaterThan(0.2);
    expect(peak(s)).toBeLessThanOrEqual(1);
    expect(Math.abs(s[0])).toBeLessThan(0.01);
    expect(Math.abs(s[s.length - 1])).toBeLessThan(0.01);
    for (const [u, v] of [
      [0, 0],
      [0.999, 0.999],
      [0.5, 0.2],
    ]) {
      const [x, y, z] = air.from(u, v);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(80);
      expect(y).toBeGreaterThan(LEVEL.halo);
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z).toBeLessThanOrEqual(2 * MID);
    }
  });
});

describe('Seraphfall’s music', () => {
  const m = dirge();

  it('is the map’s song, deterministic', () => {
    expect(SONGS.seraphfall).toBe(dirge);
    expect(Buffer.from(dirge().buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('is sixteen bars at 60 bpm: a beat a second, four chords of two bars, twice', () => {
    expect(m.length / MUSIC_RATE).toBe(64);
    expect(NAVE).toHaveLength(4);
    expect(KNELL.map(l => l.length)).toEqual([32, 32]);
  });

  it('is finite, as loud as the default music and no louder', () => {
    expect(m.every(Number.isFinite)).toBe(true);
    expect(peak(m)).toBeCloseTo(0.35, 5);
    expect(peak(m)).toBeCloseTo(peak(music()), 5);
    expect(rms(m)).toBeGreaterThan(0.03);
  });

  it('loops without a jump', () => {
    let most = 0;
    for (let i = 1; i < m.length; i++) {
      most = Math.max(most, Math.abs(m[i] - m[i - 1]));
    }
    expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(most / 2);
  });

  it('tolls in D minor: every note of the bell is of the scale, with the leading tone', () => {
    // D E F G A Bb C and C#, as pitch classes.
    const scale = [2, 4, 5, 7, 9, 10, 0, 1];
    for (const c of KNELL.join('')) {
      if (c != '.') {
        expect(scale).toContain((c.charCodeAt(0) - 37) % 12);
      }
    }
    // The bell strikes on the first beat of every bar, and rings well over the organ there.
    const second = MUSIC_RATE;
    const [struck, held] = [rms(m, 0, second / 4), rms(m, 3 * second, 3.25 * second)];
    expect(struck).toBeGreaterThan(1.3 * held);
  });

  it('holds the organ under the bell: never silent', () => {
    for (let s = 0; s < 64; s++) {
      expect(rms(m, s * MUSIC_RATE, (s + 1) * MUSIC_RATE)).toBeGreaterThan(0.01);
    }
  });
});
