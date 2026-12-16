import { describe, expect, it } from 'vitest';
import { RATE } from '../../../src/client/sfx/synth';
import { KEY, keystroke } from './blip';

describe('keystroke', () => {
  const k = keystroke(1);
  const peak = (s: Float32Array) => s.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

  it('lasts KEY.length', () => {
    expect(k.length).toBe(Math.round(KEY.length * RATE));
  });

  it('peaks at the discreet level', () => {
    expect(peak(k)).toBeLessThanOrEqual(KEY.peak + 1e-6);
    expect(peak(k)).toBeGreaterThan(KEY.peak * 0.95);
  });

  it('is deterministic per seed and differs between seeds', () => {
    expect(Array.from(keystroke(1))).toEqual(Array.from(k));
    expect(Array.from(keystroke(2))).not.toEqual(Array.from(k));
  });

  it('ends in silence', () => {
    expect(Math.abs(k[k.length - 1]!)).toBeLessThan(1e-3);
  });

  it('is low: little energy in the first difference', () => {
    let d = 0;
    let e = 0;
    for (let i = 1; i < k.length; i++) {
      d += (k[i]! - k[i - 1]!) ** 2;
      e += k[i]! ** 2;
    }
    expect(d / e).toBeLessThan(0.1);
  });
});
