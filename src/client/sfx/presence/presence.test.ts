import { describe, expect, it, vi } from 'vitest';
import { SOUND } from '../sounds';
import { admit, carry } from '.';
import type { Playing } from '.';

const NEAR = 2;
/** The dB a sound is heard at `d` metres off, the panner's inverse law taken off. */
const heard = (id: number, d: number) =>
  carry(id, d, NEAR) - 20 * Math.log10(Math.max(d, NEAR) / NEAR);

describe('a sound that must be noticed', () => {
  it('is strong within 8 m, fades on and is gone past 28 m', () => {
    const at = [0, 2, 5, 8, 12, 16, 20, 24, 27].map(d => heard(SOUND.CRAWLER_LEAP, d));
    expect(at[0]).toBeCloseTo(0);
    expect(at).toEqual([...at].sort((a, b) => b - a));
    expect(heard(SOUND.CRAWLER_LEAP, 8)).toBeCloseTo(-5);
    expect(heard(SOUND.CRAWLER_LEAP, 24)).toBeCloseTo(-26);
    expect(heard(SOUND.CRAWLER_LEAP, 28)).toBe(-Infinity);
  });

  it('leaves every other sound to the inverse law', () => {
    expect(carry(SOUND.SHRIEK, 30, NEAR)).toBe(0);
  });

  const add = (voices: Set<Playing>, vol: number, id?: number) => {
    const stop = vi.fn();
    const heard = admit(voices, vol, id);
    if (heard) {
      voices.add({ id, vol, src: { stop } });
    }
    return { heard, stop };
  };

  it('plays four at most, the nearest: the faintest goes for a louder one', () => {
    const voices = new Set<Playing>();
    add(voices, 0.01, SOUND.LASE);
    const eight = [4, 1, 3, 2, 5, 0.5, 6, 7].map(v => add(voices, v, SOUND.CRAWLER_LEAP));
    const cries = [...voices].filter(v => v.id === SOUND.CRAWLER_LEAP);
    expect(cries.map(v => v.vol).sort()).toEqual([4, 5, 6, 7]);
    expect(eight[1].stop).toHaveBeenCalledTimes(1);
    expect(eight[5].heard).toBe(false);
    // A fainter sound of another kind is left alone.
    expect(voices.size).toBe(5);
  });

  it('caps no other sound under the 24 voices', () => {
    const voices = new Set<Playing>();
    for (let k = 0; k < 24; k++) {
      expect(add(voices, 1 + k, SOUND.LASE).heard).toBe(true);
    }
    expect(add(voices, 0.5).heard).toBe(false);
    expect(add(voices, 2).heard).toBe(true);
    expect(voices.size).toBe(24);
  });
});
