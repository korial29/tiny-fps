import { describe, expect, it } from 'vitest';
import { peak, rms } from '../../../../../test/sfx';
import { key, moon, MUSIC_RATE } from '../../music';
import { dirge } from '../seraphfall';
import { SONGS, songOf } from '../songs';
import { BARS, BPM, BUGLE, CADENCE, CHANGES_MARCH, RANKS, WALK_MARCH } from './data';
import { landing } from './landing';

describe('the landing’s march (the user, 2026-12-19: 8-bit)', () => {
  const t0 = performance.now();
  const m = landing();
  const took = performance.now() - t0;
  const ref = moon();

  it('is thirty-two bars at 126 bpm, a whole number of samples a sixteenth', () => {
    expect((MUSIC_RATE * 15) % BPM).toBe(0);
    expect((m.length * BPM * 4) / (MUSIC_RATE * 60)).toBe(BARS * 16);
    expect(BARS).toBe(32);
    expect(m.length / MUSIC_RATE).toBeCloseTo(60.95, 1);
  });

  it('has a score of whole bars, a chord a bar, all of them known', () => {
    expect(CHANGES_MARCH).toHaveLength(BARS);
    expect([...CHANGES_MARCH].every(c => RANKS[c])).toBe(true);
    for (const line of BUGLE) {
      expect(line).toHaveLength(128);
    }
    expect(BUGLE).toHaveLength(4);
    for (const bar of [...Object.values(CADENCE), ...WALK_MARCH]) {
      expect(bar).toHaveLength(16);
    }
  });

  it('is in A minor, lifting to C major in the third section', () => {
    const roots = (c: string) => [...c].map(r => RANKS[r][0] % 12);
    expect(new Set(roots(CHANGES_MARCH.slice(0, 8)))).toEqual(new Set([9, 5, 7, 2, 4]));
    expect(roots(CHANGES_MARCH.slice(16, 24))[0]).toBe(0);
    // The lead's first note is the tonic's.
    expect(key(BUGLE[0]) % 12).toBe(9);
  });

  it('is deterministic', () => {
    expect(Buffer.from(landing().buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('peaks as the moon’s and is as loud, within 1.5 dB', () => {
    expect(m.every(Number.isFinite)).toBe(true);
    expect(peak(m)).toBeCloseTo(peak(ref), 5);
    const db = 20 * Math.log10(rms(m) / rms(ref));
    expect(Math.abs(db)).toBeLessThan(1.5);
  });

  it('loops without a click: the step from the end to the start is no bigger than any other', () => {
    let most = 0;
    for (let i = 1; i < m.length; i++) {
      most = Math.max(most, Math.abs(m[i] - m[i - 1]));
    }
    expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(most);
    // And both ends are quiet: the piece begins and ends on a bar line, not in a note's middle.
    expect(Math.abs(m[m.length - 1])).toBeLessThan(0.1);
  });

  it('renders fast', () => {
    expect(took).toBeLessThan(2000);
  });
});

describe('the song of a match', () => {
  it('is the landing’s march in the mode assault, whatever the map', () => {
    for (const k of ['landfall', 'highline', 'tranquility', 'seraphfall', 'other']) {
      expect(songOf(k, 'assault')).toBe(landing);
    }
  });

  it('is the map’s own in every other mode', () => {
    expect(songOf('seraphfall', 'ctf')).toBe(dirge);
    expect(songOf('tranquility')).toBe(SONGS.tranquility);
    expect(songOf('highline', 'survival')).toBe(SONGS.highline);
    expect(songOf('nowhere', 'ctf')).toBeUndefined();
  });
});
