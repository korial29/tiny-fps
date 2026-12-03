import { describe, expect, it } from 'vitest';
import { LAYERS } from './layers';
import { LOOPED, render } from './render';
import { RATE } from './synth';
import { SOUND } from './sounds';
import { peak, rms } from '../../../test/sfx';

describe('the xenomorph’s sounds', () => {
  it('come after all the others, none looped: a screech for pain, a big roar for death', () => {
    expect([
      SOUND.XENO_HISS,
      SOUND.SHRIEK,
      SOUND.CLAW,
      SOUND.STING,
      SOUND.XENO_PAIN,
      SOUND.XENO_DEATH,
      SOUND.CHITIN,
      SOUND.ACID,
      SOUND.ROAR,
      SOUND.XENO_LAND,
    ]).toEqual([60, 61, 62, 63, 64, 65, 66, 67, 68, 69]);
    for (let id = 60; id <= 69; id++) {
      expect(LOOPED).not.toContain(id);
    }
    // The voice's first oscillator: a screech, not a man's "ugh".
    expect(LAYERS[SOUND.XENO_PAIN][0][1]).toBeGreaterThan(2 * LAYERS[SOUND.PAIN][0][1]);
    // Its death a roar: deeper and longer than a man's death cry (thrown up to 330 Hz), with more
    // sound in it; the roar outlasts it.
    const [roar, scream] = [render(SOUND.XENO_DEATH), render(SOUND.DEATH)];
    const energy = (s: Float32Array) => s.reduce((m, x) => m + x * x, 0);
    expect(LAYERS[SOUND.XENO_DEATH][0][1]).toBeLessThan(330 / 2);
    expect(roar.length).toBeGreaterThan(scream.length);
    expect(energy(roar)).toBeGreaterThan(energy(scream));
  });

  // The voices of a sound: clicks (a square or noise of 10 ms at most), thumps (a falling sine
  // under 100 Hz) and wet rubs (a dull noise wobbling for 50 ms or more).
  const parts = (id: number) => {
    const v = LAYERS[id];
    const len = ([, , , a, s, d]: (typeof v)[number]) => a + s + d;
    return {
      clicks: v.filter(x => (x[0] == 0 || x[0] == 3) && len(x) <= 0.01),
      thumps: v.filter(x => x[0] == 2 && x[1] < 100 && x[2] < 0),
      rubs: v.filter(x => x[0] == 3 && x[7] <= 0.3 && x[6] > 0 && len(x) >= 0.05),
    };
  };

  it('step with dry chitin clicks, wet organic friction and a heavy impact on the stone', () => {
    const { clicks, thumps, rubs } = parts(SOUND.CHITIN);
    // The claws come down one after another, not as one click.
    expect(new Set(clicks.map(x => x[11] ?? 0)).size).toBeGreaterThanOrEqual(3);
    // The weight: deeper than a boot's thump.
    expect(thumps).toHaveLength(1);
    expect(thumps[0][1]).toBeLessThan(LAYERS[SOUND.STEP][0][1]);
    // The wet pad slides after the foot is down.
    expect(rubs).toHaveLength(1);
    expect(rubs[0][11]).toBeGreaterThan(thumps[0][11] ?? 0);
    const [paw, boot] = [render(SOUND.CHITIN), render(SOUND.STEP)];
    expect(paw.length).toBeGreaterThan(boot.length);
    expect(peak(paw)).toBeLessThan(1);
  });

  it('land heavier than they step: deeper, longer and louder, clattering and slapping wet', () => {
    const [step, fall] = [parts(SOUND.CHITIN), parts(SOUND.XENO_LAND)];
    expect(fall.thumps[0][1]).toBeLessThan(step.thumps[0][1]);
    expect(fall.clicks.length).toBeGreaterThanOrEqual(3);
    expect(fall.rubs).toHaveLength(1);
    const [paw, land] = [render(SOUND.CHITIN), render(SOUND.XENO_LAND)];
    expect(land.length).toBeGreaterThan(paw.length);
    expect(rms(land)).toBeGreaterThan(rms(paw));
  });
});

describe('the fists’ glory kill', () => {
  it('bursts a head with a short sound: the thump at once, the splatter ringing on after it', () => {
    const s = render(SOUND.SMASH);
    expect(LOOPED).not.toContain(SOUND.SMASH);
    expect(s.length / RATE).toBeGreaterThan(0.25);
    expect(s.length / RATE).toBeLessThan(0.6);
    const level = (a: number, b: number) => {
      const part = s.subarray(Math.floor(a * RATE), Math.floor(b * RATE));
      return Math.sqrt(part.reduce((n, x) => n + x * x, 0) / part.length);
    };
    // Loudest in its first 50 ms, still heard at 150 ms, then dying.
    expect(level(0, 0.05)).toBeGreaterThan(level(0.15, 0.2));
    expect(level(0.15, 0.2)).toBeGreaterThan(0.01);
    expect(level(0.15, 0.2)).toBeGreaterThan(level(0.3, 0.35));
  });
});
