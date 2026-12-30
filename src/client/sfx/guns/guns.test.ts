import { describe, expect, it } from 'vitest';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { MARINE_SOUNDS, marineSamples } from './bank';
import { RELOAD_DB, READY_DB, SHOT_DB } from './data/levels';
import { READY, RELOAD } from './data/reloads';
import { PISTOL, RIFLE } from './data/shots';
import { renderGun, takeSeed } from './render';
import type { Recipe } from './types';

const rms = (s: Float32Array, from: number, secs = 0.004) => {
  const part = s.subarray(Math.round(from * RATE), Math.round((from + secs) * RATE));
  return Math.sqrt(part.reduce((e, x) => e + x * x, 0) / part.length);
};

/** Of `r`, 5 to 50 ms after it starts: the strength at each step of a 24th of an octave from 150 Hz to 8 kHz, over some takes. */
const PER_OCTAVE = 24;
const spectrum = (r: Recipe) => {
  const steps = Math.floor(Math.log2(8000 / 150) * PER_OCTAVE);
  const power = Array.from({ length: steps }, () => 0);
  for (let take = 0; take < 8; take++) {
    const s = renderGun(r, 900 + 37 * take).subarray(0.005 * RATE, 0.05 * RATE);
    power.forEach((_, i) => {
      const w = (2 * Math.PI * 150 * 2 ** (i / PER_OCTAVE)) / RATE;
      let [c, d] = [0, 0];
      s.forEach((x, k) => {
        const fade = Math.cos(((Math.PI / 2) * k) / s.length) ** 2;
        c += x * fade * Math.cos(w * k);
        d += x * fade * Math.sin(w * k);
      });
      power[i] += c * c + d * d;
    });
  }
  return power;
};
/** The dB by which the strongest line of `r` stands over the octave and a half round it: a pitch, heard as a tube. */
const standout = (r: Recipe) => {
  const p = spectrum(r);
  const mean = (i: number, half: number) => {
    const near = p.slice(Math.max(0, i - half), i + half + 1);
    return near.reduce((a, b) => a + b, 0) / near.length;
  };
  return Math.max(...p.map((_, i) => 10 * Math.log10(mean(i, 1) / mean(i, 0.75 * PER_OCTAVE))));
};

const PARTS: (readonly [string, Recipe])[] = (['pistol', 'rifle'] as const).flatMap(gun =>
  Object.entries({ ...RELOAD[gun], ready: READY[gun] }).map(
    ([part, r]) => [`${gun} ${part}`, r] as const,
  ),
);
const topOf = (s: Float32Array) => s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

/** `r` with all that goes into its sum `k` times as strong. */
const softer = (r: Recipe, k: number): Recipe => ({
  ...r,
  blasts: r.blasts?.map(([late, len, vol]) => [late, len, k * vol] as const),
  noise: r.noise?.map(n => ({ ...n, vol: k * n.vol })),
  struck: r.struck?.map(x => ({ ...x, vol: k * x.vol })),
});
/** The share of `r` that its level bends: what is left of it once a twentieth as strong, scaled back, is taken off. */
const distortion = (r: Recipe) => {
  const [s, soft] = [renderGun(r, 900), renderGun(softer(r, 1 / 20), 900)];
  const [off, all] = s.reduce(([o, e], x, i) => [o + (x - 20 * soft[i]) ** 2, e + x * x], [0, 0]);
  return Math.sqrt(off / all);
};

describe("the reloads' contacts (the user, 2026-12-30: solid, no hollow tube)", () => {
  it.each(PARTS)('%s has no pitch', (_, r) => {
    expect(standout(r)).toBeLessThan(4.5);
  });

  it('would hear the first reloads: five modes struck once', () => {
    const modes = [
      [640, 0.007, 0.7],
      [1310, 0.006, 1],
      [2240, 0.005, 0.7],
      [3730, 0.004, 0.5],
      [5480, 0.003, 0.3],
    ] as const;
    expect(
      standout({ drive: 1.8, vol: 0.9, secs: 0.3, struck: [{ vol: 0.6, modes }] }),
    ).toBeGreaterThan(7);
  });

  it.each(PARTS)('%s is over 60 ms after its last contact', (_, r) => {
    const s = renderGun(r, 900);
    // The mass's blast marks each contact.
    const last = Math.max(...r.blasts!.map(([late]) => late));
    const top = Math.max(...Array.from({ length: 20 }, (_x, i) => rms(s, last + i / 1000)));
    expect(rms(s, last + 0.06)).toBeLessThan(top * 10 ** (-30 / 20));
  });
});

describe('the reloads as played (the user, 2026-12-30: they saturated)', () => {
  it.each(PARTS)('%s is clean', (_, r) => {
    expect(distortion(r)).toBeLessThan(0.001);
  });

  it('would hear the saturation they had', () => {
    expect(
      distortion({ ...RELOAD.rifle.home, drive: 1.8 / RELOAD.rifle.home.vol }),
    ).toBeGreaterThan(0.1);
  });

  it.each([
    ['pistol', SOUND.PISTOL_SHOT, SOUND.PISTOL_OUT],
    ['rifle', SOUND.RIFLE_SHOT, SOUND.RIFLE_OUT],
  ] as const)(
    'the %s’s keep 6 dB of headroom, and stay clearly under its shot',
    (gun, shot, out) => {
      const gain = (db: number) => 10 ** (db / 20);
      /** The loudest eighth of a second, about what the ear sums up. */
      const loudest = (s: Float32Array) => {
        let most = 0;
        for (let t = 0; t < s.length / RATE; t += 0.01) {
          const part = s.subarray(Math.round(t * RATE), Math.round((t + 0.125) * RATE));
          most = Math.max(most, Math.sqrt(part.reduce((e, x) => e + x * x, 0) / (0.125 * RATE)));
        }
        return most;
      };
      const fired = marineSamples(shot);
      const [own] = SHOT_DB[gun];
      for (const [i, db] of [
        RELOAD_DB[gun],
        RELOAD_DB[gun],
        RELOAD_DB[gun],
        READY_DB[gun],
      ].entries()) {
        const s = marineSamples(out + i);
        expect(topOf(s)).toBeLessThanOrEqual(0.5);
        // The gun gave some 0.5 dB of its top up to its laser (beam.ts).
        expect(topOf(s) * gain(db)).toBeLessThan(gain(own - 2.7) * topOf(fired));
        expect(loudest(s) * gain(db)).toBeLessThan(gain(own - 3) * loudest(fired));
      }
    },
  );
});

describe('the shots', () => {
  it.each([
    ['pistol', PISTOL],
    ['rifle', RIFLE],
  ])('%s: four takes, each its own, at its top at once and within full scale', (_, r) => {
    const all = [0, 1, 2, 3].map(i => renderGun(r, takeSeed(500, i)));
    expect(new Set(all.map(s => s[100])).size).toBe(all.length);
    for (const s of all) {
      const top = topOf(s);
      expect(top).toBeLessThanOrEqual(1);
      expect(s.subarray(0, 0.003 * RATE).some(x => Math.abs(x) > 0.7 * top)).toBe(true);
      expect(Math.abs(s.at(-1)!)).toBe(0);
    }
  });

  it('are sixteen sounds with the reloads, each rendered once', () => {
    expect(MARINE_SOUNDS).toHaveLength(16);
    expect(marineSamples(SOUND.PISTOL_SHOT)).toBe(marineSamples(SOUND.PISTOL_SHOT));
  });
});
