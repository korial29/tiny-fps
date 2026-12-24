// The landing's mounted laser gun heard (the user, 2026-12-24: "the sound is not punchy enough"): a
// shot that hits hard, low and at once, each bolt apart from the next, and a tail that is no blast.
import { describe, expect, it } from 'vitest';
import { GUN_RATE } from '../../../shared/assault/data';
import { peak, rms, sound } from '../../../../test/sfx';
import { LEVELS, gain } from '../audio';
import { GROUP, LOUD } from '../levels';
import { SOUND } from '../sounds';
import { RATE } from '../synth';

/** The sound as mixed, `db` over its level: what its callers play it at. */
const mixed = (name: keyof typeof SOUND, db = 0) => {
  const g = gain(LEVELS[+GROUP[SOUND[name]]] + (LOUD[SOUND[name]] ?? 0) + db);
  return sound(name).map(x => g * x);
};
const part = (s: Float32Array, a: number, b: number) =>
  s.subarray(Math.round(a * RATE), Math.round(b * RATE));
/** The energy of `s` from `a` to `b` Hz, by its Fourier sums 10 Hz apart. */
const band = (s: Float32Array, a: number, b: number) => {
  let e = 0;
  for (let hz = a; hz < b; hz += 10) {
    const w = (2 * Math.PI * hz) / RATE;
    let [c, d] = [0, 0];
    s.forEach((x, i) => {
      c += x * Math.cos(w * i);
      d += x * Math.sin(w * i);
    });
    e += c * c + d * d;
  }
  return e;
};
/** The loudest 20 ms. */
const loudest = (s: Float32Array) => {
  let m = 0;
  for (let t = 0; t + 0.02 < s.length / RATE; t += 0.005) {
    m = Math.max(m, rms(part(s, t, t + 0.02)));
  }
  return m;
};

describe('the mounted gun heard', () => {
  // The vehicles' blaster it had before, at its level then; the rifle at the shooter's own.
  const [shot, tail, blaster, rifle, flak, shell] = [
    mixed('MOUNTED_SHOT'),
    mixed('MOUNTED_TAIL'),
    mixed('BLASTER', -4.4),
    mixed('LASE', -8),
    mixed('FLAK_SHOT'),
    mixed('SHELL_BLAST'),
  ];

  it('hits harder than the blaster it had and than the rifle, under the flak shotgun', () => {
    expect(loudest(shot)).toBeGreaterThan(gain(6) * loudest(blaster));
    expect(loudest(shot)).toBeGreaterThan(gain(6) * loudest(rifle));
    expect(loudest(shot)).toBeLessThan(gain(-3) * loudest(flak));
  });

  it('punches the chest and still has a body in the low mids', () => {
    for (const other of [blaster, rifle]) {
      expect(band(shot, 60, 150)).toBeGreaterThan(gain(8) ** 2 * band(other, 60, 150));
      expect(band(shot, 200, 800)).toBeGreaterThan(gain(8) ** 2 * band(other, 200, 800));
    }
  });

  it('is at its full strength within 10 ms', () => {
    expect(peak(part(shot, 0, 0.01))).toBe(peak(shot));
    expect(peak(part(shot, 0, 0.005))).toBeGreaterThan(0.8 * peak(shot));
  });

  it('keeps its bolts apart in a burst, which piles up to little more than one', () => {
    const burst = new Float32Array(RATE);
    for (let k = 0; k < GUN_RATE; k++) {
      const at = Math.round((k / GUN_RATE) * RATE);
      part(shot, 0, (burst.length - at) / RATE).forEach((x, i) => (burst[at + i] += x));
    }
    const t = 6 / GUN_RATE;
    const [hit, gap] = [part(burst, t, t + 0.02), part(burst, t - 0.015, t)];
    expect(rms(gap)).toBeLessThan(gain(-10) * rms(hit));
    expect(peak(burst)).toBeLessThan(gain(2) * peak(shot));
  });

  it('rolls off for under a second, swelling in and well under a shell\u2019s blast', () => {
    expect(tail.length / RATE).toBeLessThan(1);
    expect(tail.length / RATE).toBeGreaterThan(0.6);
    expect(peak(part(tail, 0, 0.005))).toBeLessThan(0.4 * peak(tail));
    expect(loudest(tail)).toBeLessThan(gain(-6) * loudest(shell));
    expect(band(tail, 20, 200)).toBeGreaterThan(10 * band(tail, 800, 990));
  });
});
