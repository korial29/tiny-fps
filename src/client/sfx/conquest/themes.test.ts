import { describe, expect, it } from 'vitest';
import { peak, rms } from '../../../../test/sfx';
import { music, MUSIC_RATE } from '../music';
import { ONCE } from './ids';
import type { ThemeId } from './ids';
import { SONGS, theme } from './themes';
import { sixteenth, span } from './tracker';

const IDS = Object.keys(SONGS) as ThemeId[];
/** The seconds each theme lasts, as the user asked (2026-12-16), a sting with its silent tail. */
const LENGTH: Record<ThemeId, [number, number]> = {
  'intro-terran': [30, 45],
  'intro-hyoko': [30, 45],
  'intro-krigare': [30, 45],
  map: [60, 90],
  briefing: [25, 45],
  won: [5, 8],
  lost: [5, 8],
  fallen: [25, 35],
  palace: [35, 45],
};
const DRUMS = new Set([...'ktshrz.-']);

it('reads a chord line: a sign lasts over its dots, round the end, and a rest lasts nothing', () => {
  expect(span('R..5-.', 0)).toBe(3);
  expect(span('R..5-.', 3)).toBe(1);
  expect(span('R..5-.', 4)).toBe(0);
  expect(span('.0--1.', 4)).toBe(3);
});

describe.each(IDS)('the conquest’s %s theme (the user, 2026-12-16: 8-bit)', id => {
  const song = SONGS[id];
  // Best of three: a few tens of ms alone, more on a loaded runner.
  const times: number[] = [];
  const m = Array.from({ length: 3 }, () => {
    const t0 = performance.now();
    const out = theme(id);
    times.push(performance.now() - t0);
    return out;
  })[0];

  it('is whole sixteenths of whole samples, as long as asked', () => {
    expect(Number.isInteger(sixteenth(song.bpm))).toBe(true);
    expect(m.length).toBe(song.steps * sixteenth(song.bpm));
    const [lo, hi] = LENGTH[id];
    expect(m.length / MUSIC_RATE).toBeGreaterThanOrEqual(lo);
    expect(m.length / MUSIC_RATE).toBeLessThanOrEqual(hi);
  });

  it('has whole lines: each loops evenly over the theme, its chords and bars known', () => {
    const lines = [
      ...(song.parts ?? []).map(p => p.score),
      ...(song.comps ?? []).map(c => c.pattern),
    ];
    for (const l of [...lines, ...(song.kits ?? []).map(k => k.score)]) {
      expect(song.steps % l.length).toBe(0);
    }
    for (const k of song.kits ?? []) {
      expect([...k.score].every(d => DRUMS.has(d))).toBe(true);
    }
    for (const c of song.changes ?? '') {
      expect(song.table?.[c]?.length).toBeGreaterThan(1);
    }
    for (const t of [...(song.parts ?? []), ...(song.comps ?? []), ...(song.kits ?? [])]) {
      expect(t.bars ?? '9').toMatch(/^\d+$/);
    }
  });

  it('is deterministic', () => {
    expect(Buffer.from(theme(id).buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('peaks as the maps’ music, under the limiter, and is about as loud as the other music', () => {
    expect(m.every(Number.isFinite)).toBe(true);
    expect(peak(m)).toBeCloseTo(0.26, 5);
    const ratio = rms(m) / rms(music());
    expect(ratio).toBeGreaterThan(0.55);
    expect(ratio).toBeLessThan(1.2);
  });

  if (ONCE.has(id)) {
    it('plays once and ends in silence: nothing wraps onto its start', () => {
      expect(peak(m.subarray(m.length - MUSIC_RATE))).toBeLessThan(1e-3);
    });
  } else {
    it('loops without a jump and is never silent', () => {
      // A note may start on the first sample: its square's edge, no bigger than another's.
      let most = 0;
      for (let i = 1; i < m.length; i++) {
        most = Math.max(most, Math.abs(m[i] - m[i - 1]));
      }
      expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(1.01 * most);
      for (let a = 0; a + MUSIC_RATE <= m.length; a += MUSIC_RATE) {
        expect(rms(m.subarray(a, a + MUSIC_RATE))).toBeGreaterThan(0.01);
      }
    });
  }

  it('renders fast enough not to hold its scene up', () => {
    expect(Math.min(...times)).toBeLessThan(400);
  });
});
