// The blades' glory kills heard (the user, 2026-12-27): steel through a body and out of it, and his throat.
import { describe, expect, it } from 'vitest';
import { crossings, peak, rms, sound } from '../../../../test/sfx';
import { SKEWER } from '../../glory/skewer/skewer';
import { OFF, OUT, POINT, STAB as HOME } from '../../glory/skewer/data/beats';
import { TEMPLE } from '../../glory/temple/temple';
import { TROPHY, TROPHY_BLADES } from '../../glory/trophy/trophy';
import { DRAW, THROUGH as CUT } from '../../glory/trophy/data/beats';
import { OUT as FREED, STAB, THROUGH } from '../../glory/temple/data/beats';
import { CRUSH as GRIP } from '../../glory/crush/crush';
import { CLAP, CLASP, ONE, PRESS, THREE, TWO } from '../../glory/crush/data/beats';
import { LEVELS, gain } from '../audio';
import { GROUP, LOUD } from '../levels';
import { SOUND } from '../sounds';
import { RATE } from '../synth';

const part = (s: Float32Array, a: number, b: number) => s.subarray(a * RATE, b * RATE);
const TICK = 1 / 60;
/** The tick the crush cues GLORY_CREAK on. */
const CREAKS = 28;

describe('the blades’ glory kills heard', () => {
  it('cracks a skull twice, as the points go in and as they come out', () => {
    const s = sound('GLORY_BONE');
    const out = (THROUGH - STAB) * TICK;
    const lull = rms(part(s, out - 0.006, out - 0.001));
    expect(rms(part(s, 0, 0.005))).toBeGreaterThan(1.5 * lull);
    expect(rms(part(s, out, out + 0.005))).toBeGreaterThan(1.5 * lull);
  });

  it('sounds duller through a trunk than through a skull, the guard home on its tick', () => {
    const s = sound('GLORY_FLESH');
    expect(crossings(s)).toBeLessThan(crossings(sound('GLORY_BONE')));
    const home = (HOME - POINT - 1) * TICK;
    expect(rms(part(s, home, home + 0.02))).toBeGreaterThan(rms(part(s, home - 0.02, home)));
  });

  it('sucks at the steel first, then lets it ring, thin, as it comes free in both moves', () => {
    const s = sound('GLORY_DRAWN');
    const free = (OUT - OFF) * TICK;
    expect(rms(part(s, 0, 0.02))).toBeLessThan(0.1 * rms(part(s, 0.08, 0.12)));
    // Nothing but the blade's own partials, over 4 kHz: no hum.
    expect(crossings(part(s, free + 0.05, free + 0.07))).toBeGreaterThan(8000);
    for (const [{ cues }, out] of [
      [SKEWER, OUT],
      [TEMPLE, FREED],
    ] as const) {
      const [tick, , , , rate] = cues.find(c => c[1] == SOUND.GLORY_DRAWN)!;
      expect(Math.abs(tick + free / TICK / rate - out)).toBeLessThan(1.5);
    }
  });

  it('cuts a neck at once, edge first, the wet only after it', () => {
    const s = sound('GLORY_NECK');
    expect(crossings(part(s, 0, 0.012))).toBeGreaterThan(9000);
    expect(crossings(part(s, 0.06, 0.1))).toBeLessThan(crossings(part(s, 0, 0.012)));
    for (const { cues, after } of [TROPHY, TROPHY_BLADES]) {
      const at = cues.filter(c => c[1] == SOUND.GLORY_NECK).map(c => c[0]);
      expect(at).toHaveLength(1);
      expect(at[0]).toBeGreaterThan(DRAW);
      expect(at[0]).toBeLessThan(CUT);
      const ids = [...cues.map(c => c[1]), ...after.map(c => c[1])];
      expect(ids).not.toContain(SOUND.CLAW);
      expect(ids).not.toContain(SOUND.SHING);
    }
  });

  it('chokes the breath off rather than cry: gone in 0.15 s, and never the same take twice running', () => {
    const s = sound('GLORY_GASP');
    expect(rms(part(s, 0.25, 0.38))).toBeLessThan(0.2 * rms(part(s, 0, 0.12)));
    for (const { cues } of [TEMPLE, SKEWER, TROPHY]) {
      const throat = cues.filter(c => c[7]).map(c => c[1]);
      expect(throat).toEqual([SOUND.GLORY_GASP, SOUND.GLORY_CHOKE]);
    }
  });

  it('sweeps his legs with a dry knock, over long before his hips land', () => {
    const s = sound('GLORY_SWEEP');
    expect(s.length).toBeLessThan(0.25 * RATE);
    expect(rms(part(s, 0.1, 0.15))).toBeLessThan(0.3 * rms(part(s, 0, 0.05)));
    expect(crossings(part(s, 0, 0.05))).toBeLessThan(crossings(part(sound('GLORY_BONE'), 0, 0.05)));
  });

  it('crushes a skull 2 ticks after the boot, heavier than the boot, the fists or the blades', () => {
    const [boot, crush] = [sound('GLORY_BOOT'), sound('GLORY_CRUSH')];
    const at = 2 * TICK;
    expect(rms(part(crush, 0, 0.02))).toBeGreaterThan(1.5 * rms(part(boot, at, at + 0.02)));
    const loud = (n: 'GLORY_CRUSH' | 'SMASH' | 'GLORY_BONE') =>
      rms(part(sound(n), 0, 0.3)) * gain(LOUD[SOUND[n]] ?? 0);
    expect(loud('GLORY_CRUSH')).toBeGreaterThan(1.3 * loud('SMASH'));
    expect(loud('GLORY_CRUSH')).toBeGreaterThan(1.3 * loud('GLORY_BONE'));
    // Wet and low where the blades' rings: still there at 0.2 s, and without their edge.
    expect(crossings(crush)).toBeLessThan(0.5 * crossings(sound('GLORY_BONE')));
    expect(rms(part(crush, 0.2, 0.3))).toBeGreaterThan(
      3 * rms(part(sound('GLORY_BONE'), 0.2, 0.3)),
    );
  });

  it('claps two palms on a skull, the second on its tick and lighter, duller than a blade through it', () => {
    const s = sound('GLORY_CLAP');
    const second = (CLASP - CLAP) * TICK;
    expect(s.length).toBeLessThan(0.25 * RATE);
    const [one, two] = [part(s, 0, 0.02), part(s, second, second + 0.02)].map(rms);
    expect(two).toBeGreaterThan(1.3 * rms(part(s, second - 0.015, second - 0.001)));
    expect(two).toBeLessThan(one);
    expect(crossings(s)).toBeLessThan(0.5 * crossings(sound('GLORY_BONE')));
  });

  it('creaks harder at each surge of the squeeze, eased between them, done as the head bursts', () => {
    const s = sound('GLORY_CREAK');
    const at = (tick: number) => (tick - CREAKS) * TICK;
    const surges = [ONE, TWO, THREE, PRESS + 1].map(t => rms(part(s, at(t) - 0.06, at(t) + 0.02)));
    for (const [i, x] of surges.slice(1).entries()) {
      expect(x).toBeGreaterThan(1.15 * surges[i]);
    }
    for (const lull of [42, 57, 75]) {
      expect(rms(part(s, at(lull) - 0.02, at(lull) + 0.02))).toBeLessThan(0.35 * surges[1]);
    }
    expect(s.length / RATE).toBeLessThan(at(88) + 0.02);
  });

  it('muffles his scream, swelling, and shuts it before his head goes, in the lowest voice too', () => {
    for (const n of ['GLORY_STRAIN', 'GLORY_SQUEAL'] as const) {
      const s = sound(n);
      expect(rms(part(s, 0.1, 0.3))).toBeGreaterThan(1.3 * rms(part(s, 0, 0.05)));
      // The voiced part has less edge than a cry let out.
      expect(crossings(part(s, 0.05, 0.3))).toBeLessThan(
        crossings(part(sound('DEATH'), 0.05, 0.3)),
      );
    }
    const s = sound('GLORY_SQUEAL');
    const burst = ((88 - (THREE - 9)) / 60) * 0.9;
    expect(rms(part(s, burst, s.length / RATE))).toBeLessThan(0.1 * rms(part(s, 0.1, 0.4)));
  });

  it('stays under the limiter with all a kill’s cues at once on their ticks', () => {
    for (const { cues, after } of [TEMPLE, SKEWER, TROPHY, GRIP]) {
      const sum = new Float32Array(4 * RATE);
      const add = (t: number, id: number, g: number, rate: number) => {
        const s = Object.entries(SOUND).find(([, v]) => v == id)![0] as keyof typeof SOUND;
        const x = sound(s);
        const k = g * gain(LEVELS[+GROUP[id]] + (LOUD[id] ?? 0));
        for (let i = 0; i * rate < x.length; i++) {
          sum[Math.round(t * RATE) + i] += k * x[Math.floor(i * rate)];
        }
      };
      cues.forEach(([tick, id, , g, rate]) => add(tick * TICK, id, g, rate));
      after.forEach(([t, id, , g, rate]) => add(88 * TICK + t, id, g, rate));
      expect(peak(sum)).toBeLessThan(gain(-3));
    }
  });
});
