import { describe, expect, it } from 'vitest';
import { crossings, peak, rms, sound } from '../../../../test/sfx';
import { RATE } from '../synth';
import { CRAWLER_CRY, CRIES, CRY_PITCH } from './data';
import { leapCry } from './render';

describe('the crawler’s leap cry', () => {
  it('is the variant CRAWLER_CRY names', () => {
    expect(sound('CRAWLER_LEAP')).toEqual(leapCry(CRIES[CRAWLER_CRY]));
  });

  it.each(Object.entries(CRIES))(
    '%s: short, sharp, loud and bright, silent at both ends',
    (_, c) => {
      const s = leapCry(c);
      const secs = s.length / RATE;
      // 0.35 to 0.7 s whatever the crawler's pitch, less a hair for the lowest one's.
      expect(secs / CRY_PITCH[1]).toBeGreaterThan(0.35);
      expect(secs / CRY_PITCH[0]).toBeLessThan(0.72);
      expect(peak(s)).toBeLessThanOrEqual(1);
      expect(Math.abs(s[0])).toBeLessThan(0.01);
      expect(Math.abs(s.at(-1)!)).toBeLessThan(0.01);
      // The attack: half its peak within 10 ms.
      expect(peak(s.subarray(0, RATE / 100))).toBeGreaterThan(peak(s) / 2);
      // Over the rifle's bass, and fuller than a xenomorph's shriek.
      expect(crossings(s)).toBeGreaterThan(5 * crossings(sound('LASE')));
      expect(rms(s)).toBeGreaterThan(rms(sound('SHRIEK')));
    },
  );
});
