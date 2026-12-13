import { describe, expect, it } from 'vitest';
import { peak, rms } from '../../../../test/sfx';
import { key, moon, music, MUSIC_RATE, sky } from '../music';
import { CHANGES_SEA, DRIFT, KIT_SEA, PULSE_SEA, SHOALS, tide, WAVE } from './landfall';
import { held } from './score';
import { dirge, KNELL, LAMENT, MARCH, NAVE, PROCESSION } from './seraphfall';
import { SONGS } from './songs';

/** The pitch classes a song's lines use. */
const classes = (lines: string[]) =>
  new Set([...lines.join('')].filter(c => c >= 'a').map(c => key(c) % 12));

it('gives each map its own song: the others play music()', () => {
  expect(SONGS).toEqual({ tranquility: moon, highline: sky, landfall: tide, seraphfall: dirge });
});

it('reads a line: a letter lasts over its dots, round the end, and a rest lasts nothing', () => {
  expect(held('a..b-.', 0)).toBe(3);
  expect(held('a..b-.', 3)).toBe(1);
  expect(held('a..b-.', 4)).toBe(0);
  expect(held('.a--c.', 4)).toBe(3);
});

describe.each([
  { name: 'Landfall', song: tide, bpm: 90, bars: 32 },
  { name: 'Seraphfall', song: dirge, bpm: 70, bars: 24 },
])('$name’s music (the user, 2026-12-13: 8-bit)', ({ song, bpm, bars }) => {
  // Best of three, as the moon's: about 100 ms alone, more on a loaded runner.
  const times: number[] = [];
  const m = Array.from({ length: 3 }, () => {
    const t0 = performance.now();
    const out = song();
    times.push(performance.now() - t0);
    return out;
  })[0];

  it('is deterministic', () => {
    expect(Buffer.from(song().buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('is whole bars, a whole number of samples a sixteenth', () => {
    expect((MUSIC_RATE * 15) % bpm).toBe(0);
    expect((m.length * bpm * 4) / (MUSIC_RATE * 60)).toBe(bars * 16);
  });

  it('peaks as the moon’s and is about as loud as the other music', () => {
    expect(m.every(Number.isFinite)).toBe(true);
    expect(peak(m)).toBeCloseTo(0.26, 5);
    const ratio = rms(m) / rms(music());
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(1.2);
  });

  it('loops without a jump: the step from the end to the start is no bigger than any other', () => {
    let most = 0;
    for (let i = 1; i < m.length; i++) {
      most = Math.max(most, Math.abs(m[i] - m[i - 1]));
    }
    expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(most);
  });

  it('is never silent', () => {
    for (let a = 0; a + MUSIC_RATE <= m.length; a += MUSIC_RATE) {
      expect(rms(m.subarray(a, a + MUSIC_RATE))).toBeGreaterThan(0.01);
    }
  });

  it('renders fast', () => {
    expect(Math.min(...times)).toBeLessThan(1000);
  });
});

describe('Landfall’s score', () => {
  it('has a chord a bar, four sections of eight bars, and whole bars of drums and bass', () => {
    expect(CHANGES_SEA).toHaveLength(32);
    expect([...CHANGES_SEA].every(c => SHOALS[c].length == 5)).toBe(true);
    expect(DRIFT.map(l => l.length)).toEqual([128, 128, 128, 128]);
    expect([...KIT_SEA, ...PULSE_SEA, WAVE].every(l => l.length == 16)).toBe(true);
  });

  it('stays in A minor, with the B flat of the suspense and the leading G sharp', () => {
    const scale = [9, 11, 0, 2, 4, 5, 7, 10, 8];
    expect([...classes(DRIFT)].every(c => scale.includes(c))).toBe(true);
  });

  it('is calm as the sea, then rises to the action and ebbs', () => {
    const m = tide();
    const at = [0, 1, 2, 3].map(q => rms(m.subarray((q * m.length) / 4, ((q + 1) * m.length) / 4)));
    expect(at[2]).toBeGreaterThan(1.2 * at[0]);
    expect(at[2]).toBeGreaterThan(at[1]);
    expect(at[2]).toBeGreaterThan(1.1 * at[3]);
  });
});

describe('Seraphfall’s score', () => {
  it('has a chord a bar, three sections of eight bars, and whole bars of drums', () => {
    expect(PROCESSION).toHaveLength(24);
    expect([...PROCESSION].every(c => NAVE[c].length == 4)).toBe(true);
    expect(KNELL.map(l => l.length)).toEqual([32, 32]);
    expect(LAMENT).toHaveLength(128);
    expect(MARCH.every(l => l.length == 16)).toBe(true);
  });

  it('tolls and laments in D minor, with the leading tone', () => {
    const scale = [2, 4, 5, 7, 9, 10, 0, 1];
    expect([...classes([...KNELL, LAMENT])].every(c => scale.includes(c))).toBe(true);
  });
});
