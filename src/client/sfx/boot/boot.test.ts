// The sound of a weapon switched on, as the user chose it (2026-12-30): airy, from a fairly high note, its
// range small, never far into the highs.
import { describe, expect, it } from 'vitest';
import { RAIL_BOOT } from '../../combat/constants';
import { GUN_ON } from '../../gun/data/reload';
import { LAYERS } from '../layers';
import { render } from '../render';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import type { Voice } from '../synth';
import { ORDERS, READY } from './data';
import { pitchAt } from './render';

/** The first BOOT: its click, a whine and a sine sliding up, a beep. */
const FIRST: Voice[] = [
  [3, 5000, 0, 0.001, 0.004, 0.025, 0, 0.6, 0, 1, 0.4],
  [1, 180, 2.2, 0.05, 0.25, 0.2, 0.02, 0.25, 0, 1, 0.3],
  [2, 360, 2.2, 0.05, 0.25, 0.2, 0, 1, 0, 1, 0.22],
  [2, 1760, 0, 0.003, 0.04, 0.05, 0, 1, 0, 1, 0.35, 0.45],
];
const s = render(SOUND.BOOT, LAYERS);
const topOf = (x: Float32Array) => x.reduce((m, y) => Math.max(m, Math.abs(y)), 0);

/** The power of the sound from `at` to `to` (seconds) at each of `pitches`. */
const power = (at: number, to: number, pitches: number[]) => {
  const part = s.subarray(Math.round(at * RATE), Math.round(to * RATE));
  return pitches.map(hz => {
    let [c, d] = [0, 0];
    part.forEach((x, k) => {
      const y = x * Math.sin((Math.PI * k) / part.length) ** 2;
      c += y * Math.cos((2 * Math.PI * hz * k) / RATE);
      d += y * Math.sin((2 * Math.PI * hz * k) / RATE);
    });
    return c * c + d * d;
  });
};
const sweep = (from: number, to: number, by: number) =>
  Array.from({ length: Math.ceil((to - from) / by) }, (_, i) => from + i * by);
/** The strongest of `pitches` then. */
const strongest = (at: number, to: number, pitches: number[]) => {
  const p = power(at, to, pitches);
  return pitches[p.indexOf(Math.max(...p))];
};

describe('a weapon switched on', () => {
  it('starts near 165 Hz and settles near 290, heard so', () => {
    expect(pitchAt(0)).toBeCloseTo(165);
    expect(pitchAt(READY.late)).toBeGreaterThan(280);
    expect(pitchAt(1)).toBeLessThanOrEqual(290);
    // As rendered: the lowest tone and the octave over it, on the way and once arrived.
    for (const [at, to] of [
      [0.08, 0.16],
      [0.36, 0.44],
    ]) {
      const hz = pitchAt((at + to) / 2);
      expect(Math.abs(strongest(at, to, sweep(120, 340, 4)) / hz - 1)).toBeLessThan(0.05);
      expect(Math.abs(strongest(at, to, sweep(340, 700, 4)) / (2 * hz) - 1)).toBeLessThan(0.05);
    }
  });

  it('has no tone over 900 Hz, nor over 1.1 kHz for the rail gun, but a trace', () => {
    expect(READY.order * 290).toBeLessThanOrEqual(900);
    expect(RAIL_BOOT * READY.order * 290).toBeLessThanOrEqual(1100);
    const loud = Math.max(...ORDERS.map(([, vol]) => vol));
    for (const [order, vol] of ORDERS) {
      if (order * 290 > 900) {
        expect(vol).toBeLessThan(0.1 * loud);
      }
    }
    // Once the click is over: its air and the trace of saw, 13 dB under the rest.
    const [low, high] = [sweep(100, 900, 10), sweep(910, 9000, 10)].map(p =>
      power(0.04, 0.68, p).reduce((a, b) => a + b, 0),
    );
    expect(high / low).toBeLessThan(0.06);
  });

  it('is about as loud as the first one, its top no higher, at rest at both ends', () => {
    const layers: Voice[][] = [];
    layers[SOUND.BOOT] = FIRST;
    const first = render(SOUND.BOOT, layers);
    const loudest = (x: Float32Array) => {
      let most = 0;
      for (let i = 0; i < x.length; i += 441) {
        const part = x.subarray(i, i + 0.125 * RATE);
        most = Math.max(
          most,
          part.reduce((e, y) => e + y * y, 0),
        );
      }
      return 10 * Math.log10(most);
    };
    expect(Math.abs(loudest(s) - loudest(first))).toBeLessThan(1.5);
    expect(topOf(s)).toBeLessThanOrEqual(topOf(first));
    expect(Math.abs(s[0])).toBeLessThan(0.001);
    expect(Math.abs(s.at(-1)!)).toBeLessThan(0.001);
  });

  it('gives its last tone as the gun’s counter is full', () => {
    expect(READY.late).toBe(GUN_ON.up);
  });
});
