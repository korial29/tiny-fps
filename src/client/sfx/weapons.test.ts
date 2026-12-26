import { describe, expect, it } from 'vitest';
import { LAYERS } from './layers';
import { RATE } from './synth';
import { SOUND } from './sounds';
import { render } from './render';
import { seam } from './voices';
import { LOUD } from './levels';
import { peak, rms, sound } from '../../../test/sfx';

describe('the shoulder cannon’s tracking (the user, 2026-11-23)', () => {
  it('clicks three times 75 ms apart, then breathes', () => {
    const s = sound('HUNTER_TRACK');
    const at = (t: number) => rms(s.subarray(Math.round(t * RATE), Math.round((t + 0.012) * RATE)));
    for (const click of [0, 0.075, 0.15]) {
      expect(at(click)).toBeGreaterThan(4 * at(click + 0.04));
    }
    expect(at(0.36)).toBeGreaterThan(4 * at(0.25));
  });

  it('hums at 1.5 kHz while it tracks', () => {
    const s = seam(render(SOUND.HUNTER_SEEK, LAYERS));
    // The hum's strength at `hz`, over its first 0.2 s.
    const tone = (hz: number) => {
      let [re, im] = [0, 0];
      for (let i = 0; i < RATE / 5; i++) {
        re += s[i] * Math.cos((2 * Math.PI * hz * i) / RATE);
        im += s[i] * Math.sin((2 * Math.PI * hz * i) / RATE);
      }
      return Math.hypot(re, im);
    };
    expect(tone(1507)).toBeGreaterThan(5 * tone(1000));
    expect(tone(1217)).toBeGreaterThan(5 * tone(1000));
  });
});

describe('the Hunter’s views', () => {
  it('beat a heart twice a loop, under a second, its lub and dub apart', () => {
    const s = sound('HEARTBEAT');
    expect(s.length / RATE).toBeGreaterThan(0.85);
    expect(s.length / RATE).toBeLessThan(0.95);
    const at = (t: number) => rms(s.subarray(Math.round(t * RATE), Math.round((t + 0.05) * RATE)));
    expect(at(0.02)).toBeGreaterThan(5 * at(0.6));
    expect(at(0.29)).toBeGreaterThan(5 * at(0.6));
  });

  it('give the radio a slow growl: in its first seconds of six, quiet in its last two', () => {
    const s = seam(render(SOUND.STATIC, LAYERS));
    const span = (a: number, b: number) =>
      rms(s.subarray(Math.round(a * RATE), Math.round(b * RATE)));
    expect(span(0.6, 2.4)).toBeGreaterThan(3 * span(4, 5.9));
  });
});

describe('the flak shotgun\u2019s blast (the user, 2026-12-01)', () => {
  it('is the deepest and loudest of the guns, both barrels heavier still, and never clips', () => {
    const rms = (s: Float32Array) => Math.sqrt(s.reduce((a, x) => a + x * x, 0) / s.length);
    const [shot, buck, gun] = [SOUND.FLAK_SHOT, SOUND.FLAK_BUCK, SOUND.LASER].map(id => render(id));
    expect(rms(shot)).toBeGreaterThan(rms(gun));
    expect(buck.length).toBeGreaterThan(shot.length);
    expect(LOUD[SOUND.FLAK_BUCK]).toBeGreaterThan(LOUD[SOUND.FLAK_SHOT]);
    for (const s of [shot, buck]) {
      expect(peak(s)).toBeLessThanOrEqual(1);
    }
  });
});

describe('the laser rifle\u2019s shot', () => {
  it('is short enough for 20 a second, and low: in the bass and the middle', () => {
    const s = render(SOUND.LASE);
    expect(s.length / RATE).toBeLessThan(0.08);
    // Zero crossings: under 1 kHz on average over its loud part.
    const loud = s.subarray(0, Math.round(0.04 * RATE));
    let n = 0;
    for (let i = 1; i < loud.length; i++) {
      n += +(Math.sign(loud[i]) !== Math.sign(loud[i - 1]));
    }
    expect(n / 2 / 0.04).toBeLessThan(1000);
  });
});

describe('the weapons coming on (the user, 2026-11-09)', () => {
  it('begin with the click of the button at once (combat.ts plays them at the press), then power up', () => {
    for (const name of ['BOOT', 'IGNITE'] as const) {
      const s = sound(name);
      expect(rms(s.subarray(0, 0.03 * RATE))).toBeGreaterThan(0.01);
      // The katana's draw rings on (the user, 2026-12-26: finer, longer).
      expect(s.length).toBeLessThan((name == 'IGNITE' ? 1 : 0.7) * RATE);
    }
  });
});

describe('the pickups', () => {
  it('sound each their own, short (the user, 2026-11-14): health, ammo, armour', () => {
    const [pack, ammo, armor] = (['PACK', 'AMMO', 'ARMOR'] as const).map(sound);
    expect([SOUND.AMMO, SOUND.ARMOR]).toEqual([56, 57]);
    for (const s of [ammo, armor]) {
      expect(s.length / RATE).toBeGreaterThan(0.1);
      expect(s.length / RATE).toBeLessThan(0.8);
      expect(Math.max(...s.map(Math.abs))).toBeGreaterThan(0.1);
    }
    // The armour's rings the longest, the ammo's is the shortest.
    expect(armor.length).toBeGreaterThan(pack.length);
    expect(ammo.length).toBeLessThan(armor.length);
  });
});
