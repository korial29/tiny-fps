// The landing's shell fire heard (issue #964): the whistle rising over its warning, the blast
// heavier than a rocket's, the ringing high and long; rendered once a page for the chunk to bank.
import { describe, expect, it } from 'vitest';
import { SHELL_WARN } from '../../../shared/assault/data';
import { RATE } from '../synth';
import { SOUND } from '../sounds';
import { crossings, rms, sound } from '../../../../test/sfx';
import { SHELL_SOUNDS, shellSamples } from './render';

describe('the shell fire heard', () => {
  it('whistles for its warning, rising and swelling to the hit', () => {
    const s = sound('SHELL_WHISTLE');
    expect(s.length / RATE).toBeCloseTo(SHELL_WARN, 1);
    const part = (t: number) => s.subarray(Math.round(t * RATE), Math.round((t + 0.2) * RATE));
    expect(crossings(part(1.1))).toBeGreaterThan(crossings(part(0.2)));
    expect(rms(part(1.1))).toBeGreaterThan(2 * rms(part(0.2)));
  });

  it('blasts lower and longer than a rocket, and rings high for about 2 s', () => {
    const [blast, rocket, ring] = [
      sound('SHELL_BLAST'),
      sound('ROCKET_BLAST'),
      sound('SHELL_RING'),
    ];
    expect(blast.length).toBeGreaterThan(rocket.length);
    expect(crossings(ring)).toBeGreaterThan(5000);
    expect(ring.length / RATE).toBeGreaterThan(1.8);
  });

  it('renders each once a page, for the landing chunk to bank', () => {
    expect(SHELL_SOUNDS).toEqual([SOUND.SHELL_WHISTLE, SOUND.SHELL_BLAST, SOUND.SHELL_RING]);
    expect(shellSamples(SOUND.SHELL_BLAST)).toBe(shellSamples(SOUND.SHELL_BLAST));
  });
});
