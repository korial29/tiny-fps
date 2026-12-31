import { describe, expect, it } from 'vitest';
import { crossings, peak, rms } from '../../../../test/sfx';
import { CROSSBOW_COOL, CROSSBOW_RELOAD } from '../../../shared/crossbow/constants';
import { DRAWN, HIT, RELOAD, THUD, nextShot } from '../../ninja/crossbow/sounds';
import { bankGuns, marineSamples } from '../guns/bank';
import { SHOT_DB } from '../guns/data/levels';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { CROSSBOW_SOUNDS, crossbowSamples } from './bank';

const gain = (db: number) => 10 ** (db / 20);
/** The loudest eighth of a second of `s`, about what the ear sums up. */
const loudest = (s: Float32Array) => {
  let most = 0;
  for (let t = 0; t < s.length / RATE; t += 0.01) {
    const part = s.subarray(Math.round(t * RATE), Math.round((t + 0.125) * RATE));
    most = Math.max(most, rms(part) * Math.sqrt(part.length / (0.125 * RATE)));
  }
  return most;
};
const shots = [0, 1, 2, 3].map(() => nextShot());
const pistol = loudest(marineSamples(SOUND.PISTOL_SHOT)) * gain(SHOT_DB.pistol[0]);

describe('the repeating crossbow heard (the user, 2026-12-31)', () => {
  it('shoots each take in turn, over before the next bolt', () => {
    expect(new Set(shots.map(([id]) => id)).size).toBe(4);
    expect(nextShot()).toBe(shots[0]);
    for (const [id] of shots) {
      expect(crossbowSamples(id).length / RATE).toBeLessThan(CROSSBOW_COOL / 60);
    }
  });

  it('is about as loud as the pistol, and its takes as each other', () => {
    for (const [id, , own] of shots) {
      const db = 20 * Math.log10((loudest(crossbowSamples(id)) * gain(own)) / pistol);
      expect(Math.abs(db)).toBeLessThan(2);
    }
  });

  it('keeps 6 dB of headroom in the hands, clearly under a shot', () => {
    for (const [id, , own] of [...RELOAD.map(([, c]) => c), DRAWN]) {
      const s = crossbowSamples(id);
      expect(peak(s)).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(loudest(s) * gain(own)).toBeLessThan(gain(-4) * pistol);
    }
  });

  it('sizzles on what it hits, with a dull thud under it on a body', () => {
    const [hit, thud] = [HIT, THUD].map(([id]) => crossbowSamples(id));
    expect(crossings(hit)).toBeGreaterThan(3 * crossings(thud));
    // Still crackling once the thud is over.
    expect(rms(hit.subarray(0.15 * RATE, 0.25 * RATE))).toBeGreaterThan(0.02);
  });

  it('seats its battery at 0.95 s, each part over by the end of the swap', () => {
    const secs = CROSSBOW_RELOAD / 60;
    const parts = RELOAD.map(([at, [id]]) => [at * secs, crossbowSamples(id)] as const);
    const [from, home] = parts[1];
    const top = home.reduce((m, x, i) => (Math.abs(x) > Math.abs(home[m]) ? i : m), 0);
    expect(Math.abs(from + top / RATE - 0.95)).toBeLessThan(0.03);
    parts.forEach(([at, s], i) => {
      expect(at + s.length / RATE).toBeLessThan(parts[i + 1]?.[0] + 0.08 || secs);
    });
  });

  it('is banked with the marine’s guns, as the match loads', () => {
    const banked: number[] = [];
    bankGuns({ bank: id => void banked.push(id) }).forEach(step => step());
    expect(banked).toEqual(expect.arrayContaining([...CROSSBOW_SOUNDS]));
  });
});
