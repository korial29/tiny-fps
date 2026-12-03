import { describe, expect, it } from 'vitest';
import { FIRES, ZED } from '../../shared/beach';
import { AIRS, SURF, blaze, breeze, chirr, surf } from './air';
import { MUSIC_RATE } from './music';
import { RATE } from './synth';
import { render } from './render';
import { peak } from '../../../test/sfx';

describe('Landfall\u2019s ambience', () => {
  const rms = (s: Float32Array, a = 0, b = s.length) =>
    Math.sqrt(s.subarray(a, b).reduce((sum, x) => sum + x * x, 0) / (b - a));
  const air = AIRS.landfall;
  const BEDS = { surf, breeze, chirr, blaze };
  const times: Record<string, number> = {};
  const made = Object.fromEntries(
    Object.entries(BEDS).map(([name, make]) => {
      const t0 = performance.now();
      const s = make();
      times[name] = performance.now() - t0;
      return [name, s];
    }),
  );
  /** Each bed's volume for a listener at (x, z), at `t`. */
  const heard = (x: number, z: number, t = 0) => {
    const out: number[] = [];
    air.mix([x, 1.6, z], t, out);
    return out;
  };

  it('is Landfall\u2019s own: the surf, the wind, the insects and the fire', () => {
    expect(Object.keys(AIRS)).toEqual(['landfall', 'seraphfall']);
    expect(air.beds).toEqual([surf, breeze, chirr, blaze]);
  });

  describe.each(Object.keys(BEDS))('%s', name => {
    const s = made[name];

    it('is deterministic, finite and within [-1, 1]: no clipping', () => {
      expect(
        Buffer.from(BEDS[name as keyof typeof BEDS]().buffer).equals(Buffer.from(s.buffer)),
      ).toBe(true);
      expect(s.every(Number.isFinite)).toBe(true);
      expect(peak(s)).toBeLessThanOrEqual(0.8 + 1e-6);
      expect(peak(s)).toBeGreaterThan(0.2);
      expect(rms(s)).toBeGreaterThan(0.01);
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

  it('breaks two waves a loop: the surf swells to several times its quietest', () => {
    const s = made.surf;
    const n = MUSIC_RATE / 2;
    const loud = Array.from({ length: 24 }, (_, i) => rms(s, i * n, (i + 1) * n));
    expect(Math.max(...loud) / Math.min(...loud)).toBeGreaterThan(3);
    // The same wave six seconds on, within a little: the weaker ones between differ.
    const peaks = loud.map((v, i) => (v > 0.6 * Math.max(...loud) ? i : -1)).filter(i => i >= 0);
    expect(peaks.some(i => i < 12)).toBe(true);
    expect(peaks.some(i => i >= 12)).toBe(true);
  });

  it('crackles: the fire has clicks well over its rumble', () => {
    expect(peak(made.blaze) / rms(made.blaze)).toBeGreaterThan(5);
    expect(peak(made.breeze) / rms(made.breeze)).toBeLessThan(5);
  });

  it('sings high: the insects are above 4 kHz, the wind is not', () => {
    /** The share of the energy a one-pole low-pass at 2 kHz lets through. */
    const low = (s: Float32Array) => {
      const a = 1 - Math.exp((-2 * Math.PI * 2000) / MUSIC_RATE);
      let [y, kept, all] = [0, 0, 0];
      for (const x of s) {
        y += (x - y) * a;
        kept += y * y;
        all += x * x;
      }
      return kept / all;
    };
    expect(low(made.chirr)).toBeLessThan(0.25);
    expect(low(made.breeze)).toBeGreaterThan(0.4);
  });

  it('is loudest at the waterline for the surf, and still heard at the trees', () => {
    expect(heard(30, 150)[0]).toBe(SURF);
    expect(heard(60, 150)[0]).toBeLessThan(0.5 * SURF);
    expect(heard(92, 150)[0]).toBeGreaterThan(0.2 * SURF);
    expect(heard(2, 150)[0]).toBeLessThan(heard(30, 150)[0]);
  });

  it('hushes the wind among the trees (no steady hiss there) and brings the insects up', () => {
    const [shore, trees] = [heard(30, 150, 3), heard(92, 150, 3)];
    expect(shore[1]).toBeGreaterThan(0.1);
    expect(trees[1]).toBeLessThan(shore[1] / 4);
    expect(shore[2]).toBe(0);
    expect(trees[2]).toBeGreaterThan(0.3);
    // Gusts, not a steady hiss: still a third of the time or more, the gusts up to a quarter.
    const gusts = Array.from({ length: 200 }, (_, t) => heard(30, 150, t)[1]);
    expect(gusts.filter(g => g == 0).length).toBeGreaterThan(200 / 3);
    expect(Math.max(...gusts)).toBeGreaterThan(0.15);
    expect(Math.max(...gusts)).toBeLessThanOrEqual(0.25);
    for (let t = 0; t < 200; t++) {
      expect(heard(92, 150, t)[1]).toBeLessThan(0.06);
    }
  });

  it('crackles by each fire, in both halves, not at a camp', () => {
    expect(FIRES).toHaveLength(8);
    for (const [x, , z] of FIRES) {
      expect(heard(x + 2, z)[3]).toBeGreaterThan(0.8);
    }
    expect(heard(60, 174)[3]).toBe(0);
    expect(heard(60, 26)[3]).toBe(0);
  });

  it('writes its volumes into the array it is given: nothing made a frame', () => {
    const out = [9, 9, 9, 9];
    air.mix([50, 1.6, 120], 3, out);
    expect(out).toHaveLength(4);
    expect(out.every(v => v >= 0 && v <= 1)).toBe(true);
  });

  it('gives the gull four mews over a second, clean at both ends, from over the lagoon', () => {
    const s = render(0, [air.cry]);
    expect(s.length / RATE).toBeGreaterThan(1);
    expect(s.length / RATE).toBeLessThan(1.4);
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
      expect(x).toBeLessThanOrEqual(30);
      expect(y).toBeGreaterThan(10);
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z).toBeLessThanOrEqual(ZED);
    }
  });
});
