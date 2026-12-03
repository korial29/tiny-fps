import { describe, expect, it } from 'vitest';
import { MUSIC_RATE, SONGS, moon, music, sky } from './music';
import { anthem } from './anthem';
import { peak, rms } from '../../../test/sfx';

describe('music', () => {
  // Best of three, loose: the other test files compete for the CPU (about 20 ms when alone).
  const times: number[] = [];
  const m = Array.from({ length: 3 }, () => {
    const t0 = performance.now();
    const out = music();
    times.push(performance.now() - t0);
    return out;
  })[0];
  const beats = (m.length * 84) / (MUSIC_RATE * 60);

  it('is deterministic', () => {
    expect(Buffer.from(music().buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('is a whole number of beats at 84 bpm, sixteen bars: three quarters of a minute', () => {
    expect(beats).toBe(Math.round(beats));
    expect(beats / 4).toBe(16);
    expect(m.length / MUSIC_RATE).toBeGreaterThan(45);
  });

  it('is quiet, but not silent', () => {
    expect(peak(m)).toBeLessThanOrEqual(0.35 + 1e-6);
    expect(peak(m)).toBeGreaterThan(0.3);
    expect(rms(m)).toBeLessThan(0.1);
  });

  it('loops without a jump: the step from the end to the start is no bigger than any other', () => {
    let most = 0;
    for (let i = 1; i < m.length; i++) {
      most = Math.max(most, Math.abs(m[i] - m[i - 1]));
    }
    expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(most);
    expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThan(0.02);
  });

  it('is light: under a third of its energy below 200 Hz', () => {
    // Two one-pole low-passes at 200 Hz.
    const a = 1 - Math.exp((-2 * Math.PI * 200) / MUSIC_RATE);
    let [y1, y2, low, all] = [0, 0, 0, 0];
    for (const x of m) {
      y1 += (x - y1) * a;
      y2 += (y1 - y2) * a;
      low += y2 * y2;
      all += x * x;
    }
    expect(low / all).toBeLessThan(1 / 3);
  });

  it('renders fast', () => {
    expect(Math.min(...times)).toBeLessThan(400);
  });
});

describe('the moon\u2019s music', () => {
  // Best of three. About 35 ms alone, cold; a loaded CI runner took 576 ms, the full suite here up
  // to 750: its loops wait longer than music()'s for V8 to optimize them on a starved machine.
  const times: number[] = [];
  const m = Array.from({ length: 3 }, () => {
    const t0 = performance.now();
    const out = moon();
    times.push(performance.now() - t0);
    return out;
  })[0];
  const sixteenths = (m.length * 126 * 4) / (MUSIC_RATE * 60);

  it('is deterministic', () => {
    expect(Buffer.from(moon().buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('is thirty-two bars at 126 bpm, a whole number of samples a sixteenth: a minute', () => {
    expect(sixteenths).toBe(32 * 16);
    expect((MUSIC_RATE * 15) % 126).toBe(0);
    expect(m.length / MUSIC_RATE).toBeCloseTo(61, 0);
  });

  it('is as loud as the other music, its squares no louder', () => {
    expect(peak(m)).toBeCloseTo(0.26, 5);
    const ratio = rms(m) / rms(music());
    expect(ratio).toBeGreaterThan(0.8);
    expect(ratio).toBeLessThan(1.2);
  });

  it('loops without a jump: the step from the end to the start is no bigger than any other', () => {
    let most = 0;
    for (let i = 1; i < m.length; i++) {
      most = Math.max(most, Math.abs(m[i] - m[i - 1]));
    }
    expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(most);
  });

  it('plays its sixteen bars of chords twice, the second time otherwise', () => {
    const half = m.length / 2;
    let diff = 0;
    for (let i = 0; i < half; i++) {
      diff += Math.abs(m[i] - m[i + half]);
    }
    expect(diff / half).toBeGreaterThan(0.01);
  });

  it('renders fast', () => {
    expect(Math.min(...times)).toBeLessThan(1000);
  });

  it('is the moon\u2019s alone: Highline has its own, the other maps play music()', () => {
    expect(SONGS.tranquility).toBe(moon);
    expect(SONGS.highline).toBe(sky);
    expect(SONGS.rooftops).toBeUndefined();
  });
});

describe('Highline\u2019s music (the user, 2026-11-25: 8-bit, more rhythm, still airy and light)', () => {
  // Best of three, as the moon's.
  const times: number[] = [];
  const m = Array.from({ length: 3 }, () => {
    const t0 = performance.now();
    const out = sky();
    times.push(performance.now() - t0);
    return out;
  })[0];

  it('is deterministic', () => {
    expect(Buffer.from(sky().buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('is thirty-two bars at 135 bpm, a whole number of samples a sixteenth', () => {
    expect((m.length * 135 * 4) / (MUSIC_RATE * 60)).toBe(32 * 16);
    expect((MUSIC_RATE * 15) % 135).toBe(0);
    expect(m.length / MUSIC_RATE).toBeCloseTo(57, 0);
  });

  it('peaks as the moon\u2019s and is about as loud as the other music', () => {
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

  it('renders fast', () => {
    expect(Math.min(...times)).toBeLessThan(1000);
  });
});

describe('the menus\u2019 theme (the user, 2026-11-24: 8-bit, rhythmic, a chord a bar or less)', () => {
  // Best of three, as the moon's: about 50 ms alone, more on a loaded runner.
  const times: number[] = [];
  const m = Array.from({ length: 3 }, () => {
    const t0 = performance.now();
    const out = anthem();
    times.push(performance.now() - t0);
    return out;
  })[0];

  it('is deterministic', () => {
    expect(Buffer.from(anthem().buffer).equals(Buffer.from(m.buffer))).toBe(true);
  });

  it('is thirty-two bars at 105 bpm, a whole number of samples a sixteenth', () => {
    expect((m.length * 105 * 4) / (MUSIC_RATE * 60)).toBe(32 * 16);
    expect((MUSIC_RATE * 15) % 105).toBe(0);
    expect(m.length / MUSIC_RATE).toBeCloseTo(73, 0);
  });

  it('peaks as the moon\u2019s and sits a little under the other music', () => {
    expect(peak(m)).toBeCloseTo(0.26, 5);
    const ratio = rms(m) / rms(music());
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(1);
  });

  it('loops without a jump: the step from the end to the start is no bigger than any other', () => {
    let most = 0;
    for (let i = 1; i < m.length; i++) {
      most = Math.max(most, Math.abs(m[i] - m[i - 1]));
    }
    expect(Math.abs(m[0] - m[m.length - 1])).toBeLessThanOrEqual(most);
  });

  it('has no half like the other: each section its own lead and beat', () => {
    const half = m.length / 2;
    let diff = 0;
    for (let i = 0; i < half; i++) {
      diff += Math.abs(m[i] - m[i + half]);
    }
    expect(diff / half).toBeGreaterThan(0.01);
  });

  it('renders fast', () => {
    expect(Math.min(...times)).toBeLessThan(1000);
  });
});
