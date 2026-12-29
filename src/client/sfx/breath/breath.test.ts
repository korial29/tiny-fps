import { describe, expect, it } from 'vitest';
import { BANKED, LOOPED } from '../render';
import { SOUND } from '../sounds';
import { RATE } from '../synth';
import { crossings, peak, rms, sound } from '../../../../test/sfx';

describe('the breath out of the water (the user, 2026-12-29)', () => {
  const s = sound('GASP');
  const at = (a: number, b: number) => rms(s.subarray(a * RATE, b * RATE));

  it('is one breath, in the main bundle, 1 to 1.4 s long at any rate it is played', () => {
    expect([...LOOPED, ...BANKED]).not.toContain(SOUND.GASP);
    expect(s.length / RATE / 1.1).toBeGreaterThan(1);
    expect(s.length / RATE / 0.9).toBeLessThan(1.4);
    expect(peak(s)).toBeLessThan(0.9);
  });

  it('gulps the air in at once, swells, holds it for a moment and lets out a softer breath', () => {
    expect(at(0.02, 0.1)).toBeGreaterThan(0.15);
    // No hole in the intake: it would be heard as two.
    for (let t = 0; t < 0.38; t += 0.05) {
      expect(at(t, t + 0.05)).toBeGreaterThan(0.1);
    }
    expect(at(0.25, 0.4)).toBeGreaterThan(at(0.02, 0.1));
    expect(at(0.48, 0.55)).toBeLessThan(0.1 * at(0.25, 0.4));
    expect(at(0.62, 0.75)).toBeGreaterThan(0.1);
    expect(at(0.62, 0.75)).toBeLessThan(at(0.25, 0.4));
  });

  it('is brighter than the breath in a helmet as it goes in, and lower as it comes out', () => {
    const hz = (a: number, b: number) => crossings(s.subarray(a * RATE, b * RATE));
    expect(hz(0.1, 0.4)).toBeGreaterThan(crossings(sound('INHALE')) * 1.2);
    expect(hz(0.65, 0.85)).toBeLessThan(hz(0.1, 0.4) * 0.8);
  });
});
