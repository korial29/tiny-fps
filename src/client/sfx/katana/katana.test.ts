// The katana heard (the user, 2026-12-26): sharp, thin, fine steel, where it was a broad whoosh and a buzz.
import { describe, expect, it } from 'vitest';
import { crossings, peak, rms, sound } from '../../../../test/sfx';
import { LEVELS, gain } from '../audio';
import { GROUP, LOUD } from '../levels';
import { FEND_DB } from '../../combat/constants';

import { SOUND } from '../sounds';
import { RATE } from '../synth';

type Name = keyof typeof SOUND;
const part = (s: Float32Array, a: number, b: number) =>
  s.subarray(Math.round(a * RATE), Math.round(b * RATE));
/** The energy of `s` under `hz`, as a share of all of it. */
const under = (s: Float32Array, hz: number) => {
  let [low, a, b] = [0, 0, 0];
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
  for (const x of s) {
    a += (x - a) * k;
    b += (a - b) * k;
    low += b * b;
  }
  return low / (s.length * rms(s) ** 2);
};
/** When `s` is at its loudest, seconds, by its 3 ms. */
const top = (s: Float32Array) => {
  let [t, m] = [0, 0];
  for (let a = 0; a + 0.003 < s.length / RATE; a += 0.001) {
    const v = rms(part(s, a, a + 0.003));
    if (v > m) {
      [t, m] = [a, v];
    }
  }
  return t;
};
const CUTS = ['THRUST', 'ACROSS', 'SLASH', 'HEAVY'] as const;
const takes = CUTS.map(c => (['A', 'B'] as const).map(t => sound(`KATANA_${c}_${t}`)));

describe('the katana heard', () => {
  it('cuts the air thin and high, with none of the whoosh’s lows, and peaks within 60 ms', () => {
    const whoosh = sound('SWISH');
    for (const s of takes.flat()) {
      expect(crossings(s)).toBeGreaterThan(2 * crossings(whoosh));
      expect(under(s, 400)).toBeLessThan(0.1 * under(whoosh, 400));
      expect(top(s)).toBeLessThan(0.06);
    }
  });

  it('makes the cuts longer from the thrust to the heavy one, which has the most body', () => {
    const lengths = takes.map(([a]) => a.length);
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    expect(new Set(lengths).size).toBe(4);
    const body = takes.map(([a]) => under(a, 1500));
    expect(body[3]).toBeGreaterThan(Math.max(...body.slice(0, 3)));
  });

  it('has two takes of each cut that differ', () => {
    for (const [a, b] of [...takes, [sound('KATANA_HIT_A'), sound('KATANA_HIT_B')]]) {
      expect(a).not.toEqual(b);
    }
  });

  it('bites flesh with a snick first, its weight only after it', () => {
    for (const n of ['KATANA_HIT_A', 'KATANA_HIT_B', 'KATANA_DEEP'] as const) {
      const s = sound(n);
      expect(peak(part(s, 0, 0.003))).toBeGreaterThan(0.8 * peak(s));
      expect(crossings(part(s, 0, 0.012))).toBeGreaterThan(9000);
      expect(under(part(s, 0, 0.012), 400)).toBeLessThan(0.05);
      expect(under(part(s, 0.03, 0.1), 400)).toBeGreaterThan(0.1);
    }
    expect(sound('KATANA_DEEP').length).toBeGreaterThan(2 * sound('KATANA_HIT_A').length);
  });

  it('rings as it is drawn, still 0.5 s in, longer than it did as it is put away', () => {
    const s = sound('IGNITE');
    expect(peak(part(s, 0.5, 0.6))).toBeGreaterThan(0.02);
    expect(s.length).toBeGreaterThan(sound('SHING').length * 1.5);
  });

  it('stays under the limiter as a cut, its hit and its kill stack', () => {
    const sum = new Float32Array(2 * RATE);
    const add = (n: Name, at: number, db = 0) => {
      const g = gain(LEVELS[+GROUP[SOUND[n]]] + (LOUD[SOUND[n]] ?? 0) + db);
      sound(n).forEach((x, i) => (sum[Math.round(at * RATE) + i] += g * x));
    };
    add('KATANA_HEAVY_A', 0, 1.6);
    for (const n of ['KATANA_DEEP', 'KATANA_KILL', 'SEVER', 'HIT', 'ZAP'] as const) {
      add(n, 0.067);
    }
    // The limiter turns the sum down from -3 dB on.
    expect(peak(sum)).toBeLessThan(gain(-3));
  });

  it('stops a cut with a short dense clash, two takes, and rings long and higher for a parry', () => {
    const [a, b] = [sound('KATANA_BLOCK_A'), sound('KATANA_BLOCK_B')];
    const [timed, shot] = [sound('KATANA_PARRIED'), sound('KATANA_PARRY')];
    expect(a).not.toEqual(b);
    for (const s of [a, b]) {
      expect(s.length / RATE).toBeLessThan(0.3);
      // Choked: next to nothing left of it after 0.15 s, where the parry still rings.
      expect(rms(part(s, 0.15, 0.2))).toBeLessThan(0.1 * rms(part(timed, 0.15, 0.2)));
      expect(crossings(part(timed, 0, 0.1))).toBeGreaterThan(1.3 * crossings(part(s, 0, 0.1)));
    }
    expect(timed.length).toBeGreaterThan(1.7 * shot.length);
    expect(under(timed, 1500)).toBeLessThan(under(shot, 1500));
  });

  it('raises the guard with a touch of steel, far quieter than the blade put away', () => {
    const s = sound('KATANA_GUARD');
    expect(s.length / RATE).toBeLessThan(0.2);
    const [up, away] = [peak(s) * gain(FEND_DB.raise), peak(sound('KATANA_SHEATHE')) * gain(-4.4)];
    expect(up).toBeLessThan(0.5 * away);
  });
});
