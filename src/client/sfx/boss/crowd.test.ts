import { describe, expect, it } from 'vitest';
import { peak, rms } from '../../../../test/sfx';
import { MUSIC_RATE } from '../music';
import { CROWD, CROWD_SECONDS } from './data';
import { crowd } from './crowd';

describe.each(CROWD)('the crowd’s %s (8-bit, synthesised at load)', id => {
  const t0 = performance.now();
  const s = crowd(id);
  const ms = performance.now() - t0;

  it('lasts as asked, finite, peaking as the music, the same every load', () => {
    expect(Math.abs(s.length / MUSIC_RATE - CROWD_SECONDS[id])).toBeLessThan(0.001);
    expect(s.every(Number.isFinite)).toBe(true);
    expect(peak(s)).toBeCloseTo(0.26, 5);
    expect(Buffer.from(crowd(id).buffer).equals(Buffer.from(s.buffer))).toBe(true);
  });

  if (id == 'murmur') {
    it('loops without a jump and is never silent', () => {
      let most = 0;
      for (let i = 1; i < s.length; i++) {
        most = Math.max(most, Math.abs(s[i] - s[i - 1]));
      }
      expect(Math.abs(s[0] - s[s.length - 1])).toBeLessThanOrEqual(1.01 * most);
      for (let a = 0; a + MUSIC_RATE / 4 <= s.length; a += MUSIC_RATE / 4) {
        expect(rms(s.subarray(a, a + MUSIC_RATE / 4))).toBeGreaterThan(0.02);
      }
    });
  } else {
    it('shouts at once and dies away by its end', () => {
      expect(rms(s.subarray(0, MUSIC_RATE / 2))).toBeGreaterThan(0.03);
      expect(rms(s.subarray(s.length - MUSIC_RATE / 10))).toBeLessThan(
        0.15 * rms(s.subarray(0, MUSIC_RATE / 2)),
      );
    });
  }

  it('renders fast enough for the load', () => {
    expect(ms).toBeLessThan(200);
  });
});
