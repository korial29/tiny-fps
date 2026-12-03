import { describe, expect, it } from 'vitest';
import { LAYERS } from './layers';
import { LOOPED, render } from './render';
import { RATE } from './synth';
import { SOUND } from './sounds';
import { seam } from './voices';
import { crossings, peak, rms, sound } from '../../../test/sfx';

describe('the rover', () => {
  const engine = seam(render(SOUND.ENGINE));
  const skid = seam(render(SOUND.SKID));
  /** The level of each 50 ms of a loop over the level of the whole. */
  const levels = (s: Float32Array) =>
    Array.from(
      { length: Math.floor(s.length / (0.05 * RATE)) },
      (_, i) => rms(s.subarray(i * 0.05 * RATE, (i + 1) * 0.05 * RATE)) / rms(s),
    );
  /** How much of a tone at `hz` there is in `s`: its amplitude. */
  const tone = (s: Float32Array, hz: number) => {
    let [re, im] = [0, 0];
    s.forEach((x, i) => {
      re += x * Math.cos((2 * Math.PI * hz * i) / RATE);
      im += x * Math.sin((2 * Math.PI * hz * i) / RATE);
    });
    return (2 * Math.hypot(re, im)) / s.length;
  };

  it('has three sounds after all the others, whose ids stay: an engine and a skid that loop, a thud that does not', () => {
    expect([SOUND.ENGINE, SOUND.THUD, SOUND.SKID]).toEqual([40, 41, 42]);
    expect(SOUND.CHARGE).toBe(39);
    expect(LOOPED).toContain(SOUND.ENGINE);
    expect(LOOPED).toContain(SOUND.SKID);
    expect(LOOPED).not.toContain(SOUND.THUD);
  });

  it('has an engine of tones: a low motor, its whine two octaves up and a whistle over it', () => {
    const body = engine.subarray(0.2 * RATE, 1.8 * RATE);
    expect(tone(body, 49.08)).toBeGreaterThan(0.1);
    expect(tone(body, 195.93)).toBeGreaterThan(0.1);
    expect(tone(body, 588.04)).toBeGreaterThan(0.03);
    // Nothing between them: tones, not a rumble.
    expect(tone(body, 130)).toBeLessThan(0.02);
    expect(tone(body, 400)).toBeLessThan(0.02);
    // Low enough to be played an octave up at speed.
    expect(crossings(engine)).toBeLessThan(1500);
  });

  it('keeps the engine’s level through the loop’s join, whatever pitch it is played at: no throb every two seconds', () => {
    for (const l of levels(engine)) {
      expect(l).toBeGreaterThan(0.85);
      expect(l).toBeLessThan(1.2);
    }
  });

  it('makes a landing a deep thud, longer and heavier than a step’s, that dies away', () => {
    const s = sound('THUD');
    expect(s.length).toBeGreaterThan(sound('LAND').length * 1.3);
    expect(s.length / RATE).toBeLessThan(0.5);
    expect(peak(s.subarray(0, 0.03 * RATE))).toBe(peak(s));
    expect(peak(s)).toBeGreaterThan(0.8);
    expect(rms(s)).toBeGreaterThan(rms(sound('LAND')));
    // In the bass: a few hundred zero crossings a second in its loud part.
    expect(crossings(s.subarray(0, 0.15 * RATE))).toBeLessThan(500);
    expect(rms(s.subarray(0.22 * RATE))).toBeLessThan(0.25 * rms(s.subarray(0, 0.05 * RATE)));
  });

  it('makes the skid a steady bed of grit, lower than the scrape of a slide', () => {
    expect(crossings(skid)).toBeGreaterThan(500);
    expect(crossings(skid)).toBeLessThan(crossings(seam(render(SOUND.SCRAPE))) / 2);
    for (const l of levels(skid)) {
      expect(l).toBeGreaterThan(0.75);
      expect(l).toBeLessThan(1.3);
    }
    // Noise, not a tone.
    expect(tone(skid, 700)).toBeLessThan(0.05);
  });
});

describe('a vehicle’s damage', () => {
  it('keeps its four sounds at fixed ids as more sounds are added', () => {
    expect([SOUND.HULL, SOUND.ARC, SOUND.WRECK, SOUND.CRUMBLE]).toEqual([47, 48, 49, 50]);
    expect([SOUND.DOOR, SOUND.SHUT]).toEqual([45, 46]);
    expect([SOUND.ALARM, SOUND.STRIKE]).toEqual([58, 59]);
    expect(LAYERS).toHaveLength(Object.keys(SOUND).length);
    for (const id of [47, 48, 49, 50]) {
      expect(LOOPED).not.toContain(id);
    }
  });

  it('makes the hit and the arc short, the explosion the longest and the loudest in the bass', () => {
    const [hull, arc, wreck, crumble] = [47, 48, 49, 50].map(id => render(id));
    const secs = (s: Float32Array) => s.length / RATE;
    const level = (s: Float32Array) => Math.sqrt(s.reduce((a, x) => a + x * x, 0) / s.length);
    for (const s of [hull, arc, wreck, crumble]) {
      expect(level(s)).toBeGreaterThan(0.02);
      expect(Math.max(...s.map(Math.abs))).toBeLessThanOrEqual(1);
    }
    expect(secs(hull)).toBeLessThan(0.4);
    expect(secs(arc)).toBeLessThan(0.3);
    expect(secs(wreck)).toBeGreaterThan(0.9);
    expect(secs(crumble)).toBeGreaterThan(0.8);
    /** The share of the changes of sign: low for a rumble, high for a hiss. */
    const bright = (s: Float32Array) =>
      s.reduce((n, x, i) => n + +(i > 0 && x * s[i - 1] < 0), 0) / s.length;
    expect(bright(wreck)).toBeLessThan(bright(arc));
    expect(bright(wreck)).toBeLessThan(bright(crumble));
  });
});

describe('the ship (the user, 2026-11-12)', () => {
  it('has three sounds after all the others, whose ids stay: a blaster, a jet that loops, a crash', () => {
    expect([SOUND.BLASTER, SOUND.JET, SOUND.CRASH]).toEqual([51, 52, 53]);
    expect(LOOPED).toContain(SOUND.JET);
    expect(LOOPED).not.toContain(SOUND.BLASTER);
    expect(LOOPED).not.toContain(SOUND.CRASH);
  });

  it('makes the blaster a chirp that falls fast from the treble: bright at first, far lower at its end', () => {
    const s = sound('BLASTER');
    expect(s.length / RATE).toBeLessThan(0.3);
    expect(peak(s.subarray(0, 0.02 * RATE))).toBeGreaterThan(0.3);
    const [head, tail] = [s.subarray(0, 0.04 * RATE), s.subarray(0.12 * RATE, 0.2 * RATE)];
    expect(crossings(head)).toBeGreaterThan(2500);
    expect(crossings(tail)).toBeLessThan(crossings(head) / 3);
  });

  it('makes the crash longer and heavier than a hit on the hull, in the bass', () => {
    const s = sound('CRASH');
    expect(s.length).toBeGreaterThan(sound('HULL').length);
    expect(rms(s)).toBeGreaterThan(rms(sound('HULL')));
    expect(peak(s)).toBeGreaterThan(0.8);
  });
});
