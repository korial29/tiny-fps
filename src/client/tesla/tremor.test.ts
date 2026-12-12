import { describe, expect, it } from 'vitest';
import { TREMOR } from './constants';
import { strainOf, tremor } from './tremor';

describe('the Tesla gun fighting the hands', () => {
  it('is still with no bolt out, harder as it holds and as it heats', () => {
    expect(strainOf(false, 1, 1)).toBe(0);
    expect(strainOf(true, 0, 0)).toBe(1);
    expect(strainOf(true, 1, 0)).toBeGreaterThan(strainOf(true, 0.5, 0));
    expect(strainOf(true, 0, 1)).toBeGreaterThan(strainOf(true, 0, 0));
  });

  it('wanders slowly and buzzes fast, within a centimetre or two', () => {
    const out = [0, 0, 0, 0];
    const k = strainOf(true, 1, 1);
    let [most, nose] = [0, 0];
    for (let t = 0; t < 3; t += 1 / 240) {
      tremor(t, k, out);
      most = Math.max(most, Math.hypot(out[0], out[1]));
      nose = Math.max(nose, Math.hypot(out[2], out[3]));
    }
    expect(most).toBeGreaterThan(TREMOR.wander);
    expect(most).toBeLessThan(0.02);
    expect(nose).toBeLessThan(0.04);
    expect(tremor(1, 0, out).map(Math.abs)).toEqual([0, 0, 0, 0]);
  });
});
