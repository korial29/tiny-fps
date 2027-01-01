import { describe, expect, it } from 'vitest';
import { LAYERS } from './layers';
import { LOOPED } from './render';
import { RATE } from './synth';
import { CAVES_SOUNDS } from './caves/render';
import { SOUND } from './sounds';
import { STORM_IDS } from './storm/ids';
import { MARINE_SOUNDS } from './guns/bank';
import { crossings, peak, pitch, rms, samplesOf, sound } from '../../../test/sfx';

describe('the sounds of the game', () => {
  it('are one entry per id, and the looped ones are the wind, the scrape, the hum, the buzz, the gun’s charge, the rover’s engine and skid, the ship’s jet, the Hunter’s radio static, his cannon’s tracking hum, the swim, the Tesla bolt’s snarl, a landing barge’s engine, the Jarl’s axe in flight, the Dreadnought’s laser, Kazehime’s storm, the infiltration’s wind and the landing’s rain, swell and wind', () => {
    expect(LAYERS).toHaveLength(Object.keys(SOUND).length);
    expect(Object.values(SOUND).sort((a, b) => a - b)).toEqual(LAYERS.map((_, i) => i));
    expect(LOOPED).toEqual([
      SOUND.WIND,
      SOUND.SCRAPE,
      SOUND.HUM,
      SOUND.BUZZ,
      SOUND.CHARGE,
      SOUND.ENGINE,
      SOUND.SKID,
      SOUND.JET,
      SOUND.STATIC,
      SOUND.HUNTER_SEEK,
      SOUND.SWIM,
      SOUND.TESLA_SNARL,
      SOUND.BARGE_ENGINE,
      SOUND.JARL_AXE,
      SOUND.DREAD_HUM,
      SOUND.KAZE_STORM,
      SOUND.NIGHT_WIND,
      SOUND.CAVES_WIND,
      SOUND.CAVES_STREAM,
      SOUND.CAVES_FALL,
      SOUND.CAVES_INSECTS,
      SOUND.CAVES_ENGINE,
      SOUND.HALBERD_HUM,
      SOUND.CHIEF_RING,
      SOUND.CHIEF_BLADE,
      SOUND.CHIEF_WHIRL,
      SOUND.STORM_RAIN,
      SOUND.STORM_ROOF,
      SOUND.STORM_SEA,
      SOUND.STORM_WIND,
      SOUND.SABRE_HUM,
      SOUND.JARL_FIRE,
    ]);
  });

  describe.each(Object.entries(SOUND).filter(([, id]) => !LOOPED.includes(id)))('%s', (_, id) => {
    const s = samplesOf(id);

    it('is deterministic, audible and within [-1, 1]', () => {
      expect(samplesOf(id)).toEqual(s);
      expect(peak(s)).toBeGreaterThan(0.3);
      expect(peak(s)).toBeLessThanOrEqual(1);
    });

    it('starts and ends silent, and is short', () => {
      // The marine's shots are at their top at once: a crack has no fade in (guns/guns.test.ts).
      if (!MARINE_SOUNDS.includes(id) || id > SOUND.RIFLE_SHOT_D) {
        expect(Math.abs(s[0])).toBeLessThan(0.01);
      }
      expect(Math.abs(s[s.length - 1])).toBeLessThan(0.01);
      expect(s.length).toBeGreaterThan(0.03 * RATE);
      // The flag sounds are phrases, up to a second; the harpoon's unfolding lasts as long as it
      // (HARPOON_DRAW, 1.1 s) and its lock rings after it. The flak shotgun's blasts roll on, the
      // most powerful gun's (the user, 2026-12-01): 1.2 s, both barrels 1.65; so does a rocket's explosion.
      const flak = id == SOUND.FLAK_SHOT || id == SOUND.FLAK_BUCK || id == SOUND.ROCKET_BLAST;
      // A shell's whistle lasts its warning (SHELL_WARN, 1.5 s), its blast rolls on, the ringing
      // in the ears fades over 2 s (issue #964).
      // A barge's ramp falls for 0.8 s before it crashes and rings on (the user, 2026-12-22).
      // The toll of the Dictator's empty bar rings away in under 2 s, his others in under 1.2;
      // of his shell's, the spiral lasts its throw and the light he gathers its 4.2 s (2026-12-25).
      const shell =
        (id >= SOUND.SHELL_WHISTLE && id <= SOUND.BARGE_RAMP) ||
        (id >= SOUND.BOSS_WARN && id <= SOUND.KAZE_DEATH) ||
        // The chief's last as long as his specials' own moments (2026-12-30).
        (id >= SOUND.CHIEF_SLAM_WIND && id <= SOUND.CHIEF_COMES) ||
        (id >= SOUND.JARL_HIT && id <= SOUND.KAZE_ORDER) ||
        id == SOUND.NIGHT_EASE;
      // The Dreadnought's burst lasts its 3 s, its steam and its end nearly as long; Kazehime takes 2.5 s to come
      // and 3 to go, her gust as long as it is told and blows.
      const long = [
        SOUND.BOSS_SPIRAL,
        SOUND.BOSS_GATHER,
        SOUND.DREAD_SPRAY,
        SOUND.DREAD_VENT,
        SOUND.DREAD_RAM,
        SOUND.DREAD_DEATH,
        SOUND.KAZE_SUMMON,
        SOUND.KAZE_GUST,
        SOUND.KAZE_EYE,
        SOUND.KAZE_DEATH,
        // The night's far sounds take their time, the siren turns three times (2026-12-28).
        SOUND.NIGHT_OWL,
        SOUND.NIGHT_DOG,
        SOUND.NIGHT_GATE,
        SOUND.NIGHT_SIREN,
        // A breath in and out of it, out of the water (2026-12-29).
        SOUND.GASP,
        // The guards' chief gone: a second gathered, the blow, its dust (2026-12-31).
        SOUND.CHIEF_VANISH,
        // The caves' ring on in the rock (2026-12-28); the ship takes 4 s to go.
        ...CAVES_SOUNDS,
        // A thunder rolls on for 9 s, at half the rate (2026-12-31).
        ...Object.values(STORM_IDS),
      ].some(l => l == id);
      expect(s.length).toBeLessThan(
        (long
          ? 4.6
          : id == SOUND.HARPOON_OPEN
            ? 1.4
            : shell
              ? 2
              : flak
                ? 1.7
                : id >= SOUND.TAKE
                  ? 1
                  : 0.4) * RATE,
      );
    });
  });

  it('give the capture a longer phrase than the take, and the drop a lower pitch than the return', () => {
    expect(sound('CAPTURE').length).toBeGreaterThan(sound('TAKE').length * 3);
    expect(sound('CAPTURE').length).toBeGreaterThan(0.6 * RATE);
    // Zero crossings: the drop is a fall from 330 Hz, the return a chime from 659 up.
    expect(crossings(sound('DROP'))).toBeLessThan(crossings(sound('RETURN')));
  });

  it('give the gun seven sounds: a shot, the hit, hurt, down, the pickups and the empty click', () => {
    const gun = ['LASER', 'HIT', 'HURT', 'DOWN', 'GUN', 'PACK', 'DRY'] as const;
    expect(gun.map(n => SOUND[n])).toEqual([16, 17, 18, 19, 20, 21, 22]);
  });

  it('make the shot fall from the treble to the bass, short and clean enough for 8.6 a second', () => {
    const s = sound('LASER');
    // Under the 116 ms between two shots, even played at the lowest pitch combat.ts gives it.
    expect(s.length / RATE / 0.94).toBeLessThan(0.116);
    // The attack is clean: the loudest sample in the first 5 ms, and the last third dies away.
    expect(peak(s.subarray(0, 0.005 * RATE))).toBe(peak(s));
    expect(rms(s.subarray(0.07 * RATE))).toBeLessThan(0.3 * rms(s.subarray(0, 0.03 * RATE)));
    // High at the start, low at the end: zero crossings give the pitch.
    const hz = (a: number, b: number) => crossings(s.subarray(a * RATE, b * RATE)) / 2;
    expect(hz(0.001, 0.015)).toBeGreaterThan(1000);
    expect(hz(0.06, 0.09)).toBeLessThan(500);
    expect(rms(s)).toBeLessThan(0.5);
  });

  it('make the rail gun’s crackle short, to play again and again, loud and noisy', () => {
    expect(SOUND.RAIL).toBe(28);
    const s = sound('RAIL');
    expect(s.length / RATE).toBeLessThan(0.15);
    expect(peak(s)).toBeGreaterThan(0.3);
    // Noisy: it crosses zero thousands of times a second.
    expect(crossings(s) / (s.length / RATE)).toBeGreaterThan(3000);
  });

  describe('the Tesla gun as powerful lightning (the user, 2026-12-12)', () => {
    /** Zero crossings a second of `s` from `a` to `b` seconds. */
    const hz = (s: Float32Array, a: number, b: number) => crossings(s.subarray(a * RATE, b * RATE));

    it('strike with a thunder crack: loud in its first 10 ms, a deep boom after it, under 0.8 s', () => {
      const s = sound('TESLA_CRACK');
      expect(LOOPED).not.toContain(SOUND.TESLA_CRACK);
      expect(s.length / RATE).toBeLessThan(0.8);
      expect(peak(s.subarray(0, 0.01 * RATE))).toBeGreaterThan(0.8);
      // White noise at first, then the boom: far fewer crossings once the crack is gone.
      expect(hz(s, 0, 0.02)).toBeGreaterThan(5000);
      expect(hz(s, 0.2, 0.4)).toBeLessThan(400);
      expect(rms(s.subarray(0.2 * RATE, 0.4 * RATE))).toBeGreaterThan(0.1);
    });

    it('growl deep while the bolt holds, about 55 Hz (from 110), looped', () => {
      const s = sound('BUZZ');
      expect(LOOPED).toContain(SOUND.BUZZ);
      expect(pitch(s, 0.5, 400)).toBeGreaterThan(45);
      expect(pitch(s, 0.5, 400)).toBeLessThan(65);
    });

    it('snarl over the growl, looped: as deep, brighter and with sharp snaps', () => {
      const [s, growl] = [sound('TESLA_SNARL'), sound('BUZZ')];
      expect(LOOPED).toContain(SOUND.TESLA_SNARL);
      expect(s.length / RATE).toBeCloseTo(growl.length / RATE, 2);
      expect(pitch(s, 0.5, 400)).toBeGreaterThan(45);
      expect(pitch(s, 0.5, 400)).toBeLessThan(65);
      expect(crossings(s)).toBeGreaterThan(crossings(growl) * 1.5);
      // A snap at 0.13 s stands over the bed.
      expect(peak(s.subarray(0.13 * RATE, 0.14 * RATE))).toBeGreaterThan(1.5 * rms(s));
    });

    it('snap short, sharp and noisy, to play again and again at random', () => {
      const s = sound('TESLA_SNAP');
      expect(LOOPED).not.toContain(SOUND.TESLA_SNAP);
      expect(s.length / RATE).toBeLessThan(0.06);
      expect(peak(s.subarray(0, 0.005 * RATE))).toBe(peak(s));
      expect(crossings(s)).toBeGreaterThan(3000);
    });

    it('clack as the bolt grips a foe: a hard click and a knock, under 0.15 s', () => {
      const s = sound('TESLA_CLACK');
      expect(LOOPED).not.toContain(SOUND.TESLA_CLACK);
      expect(s.length / RATE).toBeLessThan(0.15);
      expect(peak(s.subarray(0, 0.005 * RATE))).toBeGreaterThan(0.7);
      expect(rms(s.subarray(0.1 * RATE))).toBeLessThan(0.3 * rms(s.subarray(0, 0.04 * RATE)));
    });

    it('die away as it is let go: a hiss and a rumble over 0.6 to 1 s', () => {
      const s = sound('TESLA_TAIL');
      expect(LOOPED).not.toContain(SOUND.TESLA_TAIL);
      expect(s.length / RATE).toBeGreaterThan(0.6);
      expect(s.length / RATE).toBeLessThan(1);
      const at = (a: number, b: number) => rms(s.subarray(a * RATE, b * RATE));
      expect(at(0.02, 0.15)).toBeGreaterThan(0.2);
      expect(at(0.5, 0.7)).toBeLessThan(0.3 * at(0.02, 0.15));
      // The hiss over the rumble: noisy all through, though the rumble holds the crossings down.
      expect(hz(s, 0.02, 0.3)).toBeGreaterThan(1000);
    });
  });

  it('make the laser rifle’s shot short and deep in the bass, under the gun’s', () => {
    const s = sound('LASE');
    expect(s.length / RATE).toBeLessThan(0.1);
    expect(peak(s)).toBeGreaterThan(0.3);
    // About 160 crossings a second, two octaves under the old shot's 600.
    expect(crossings(s)).toBeLessThan(crossings(sound('LASER')) / 5);
  });

  it('make the splash of a plasma ball short, loud and noisier than the shot', () => {
    expect(SOUND.SPLASH).toBe(26);
    const s = sound('SPLASH');
    expect(s.length / RATE).toBeLessThan(0.25);
    expect(peak(s)).toBeGreaterThan(0.5);
    expect(crossings(s)).toBeGreaterThan(crossings(sound('LASER')) * 1.5);
  });

  it('make the blast of a charged shot long and deep: half a second and more, diving under the plain shot', () => {
    expect(SOUND.BLAST).toBe(27);
    const s = sound('BLAST');
    expect(s.length / RATE).toBeGreaterThan(0.5);
    expect(s.length / RATE).toBeGreaterThan((sound('LASER').length / RATE) * 4);
    // Clean at the start, and lower at the end than at the start.
    expect(peak(s.subarray(0, 0.01 * RATE))).toBeGreaterThan(0.3);
    const hz = (a: number, b: number) => crossings(s.subarray(a * RATE, b * RATE)) / 2;
    expect(hz(0.3, 0.45)).toBeLessThan(hz(0.005, 0.05));
  });

  it('make the hit a short high ping of one to two kHz that dies away fast, like Quake 3', () => {
    const s = sound('HIT');
    expect(s.length / RATE).toBeLessThan(0.2);
    // Zero crossings give twice the pitch of the main tone.
    const hz = (a: number, b: number) =>
      s
        .subarray(a * RATE, b * RATE)
        .reduce((n, x, i, v) => n + +(i > 0 && v[i - 1] < 0 !== x < 0), 0) /
      (b - a) /
      2;
    expect(hz(0.002, 0.03)).toBeGreaterThan(1000);
    expect(hz(0.002, 0.03)).toBeLessThan(2600);
    // Gone: a hundredth of the start's level 120 ms in.
    expect(peak(s.subarray(0.12 * RATE))).toBeLessThan(0.1 * peak(s.subarray(0, 0.03 * RATE)));
  });

  it('make hurt lower than the hit, and going down the longest of the gun sounds', () => {
    expect(crossings(sound('HURT'))).toBeLessThan(crossings(sound('HIT')));
    for (const n of ['LASER', 'HIT', 'HURT', 'GUN', 'PACK', 'DRY'] as const) {
      expect(sound('DOWN').length).toBeGreaterThan(sound(n).length);
    }
  });

  it('make the dry click the shortest', () => {
    for (const n of ['LASER', 'HIT', 'HURT', 'DOWN', 'GUN', 'PACK'] as const) {
      expect(sound('DRY').length).toBeLessThan(sound(n).length);
    }
  });

  it('make the death cry longer than the cry of pain, both lower than the hit', () => {
    expect(sound('DEATH').length).toBeGreaterThan(sound('PAIN').length);
    const hit = crossings(sound('HIT')) / sound('HIT').length;
    for (const n of ['PAIN', 'DEATH'] as const) {
      expect(crossings(sound(n)) / sound(n).length).toBeLessThan(hit);
    }
  });

  it('reloads the harpoon with a very short slide and a brief click (the user, 2026-11-25)', () => {
    const s = sound('HARPOON_RELOAD');
    const at = (a: number, b: number) => rms(s.subarray(a * RATE, b * RATE));
    expect(s.length / RATE).toBeLessThan(0.3);
    // The slide, then the click as the bolt seats (harpoonFeed() over 0.26 s) louder than it.
    expect(at(0.03, 0.15)).toBeGreaterThan(0.02);
    expect(at(0.23, 0.245)).toBeGreaterThan(2 * at(0.17, 0.2));
  });

  it('make the death cry a brief cry of pain (the user, 2026-11-17): loud at once, falling, under half a second', () => {
    for (const n of ['DEATH', 'HER_DEATH'] as const) {
      const s = sound(n);
      const at = (a: number, b: number) => rms(s.subarray(a * RATE, b * RATE));
      expect(s.length / RATE).toBeLessThan(0.45);
      expect(at(0, 0.04)).toBeGreaterThan(0.2);
      expect(at(0.2, 0.25)).toBeLessThan(0.8 * at(0.03, 0.08));
      expect(at(s.length / RATE - 0.06, s.length / RATE)).toBeLessThan(0.02);
      // Quieter than the groans: it was too loud.
      expect(Math.max(...s.map(Math.abs))).toBeLessThan(0.6);
    }
  });

  it('throw his cry up to about 330 Hz at once, then let it fall', () => {
    const s = sound('DEATH');
    expect(pitch(s, 0.04, 110)).toBeGreaterThan(290);
    expect(pitch(s, 0.04, 110)).toBeLessThan(380);
    expect(pitch(s, 0.25, 110)).toBeLessThan(0.9 * pitch(s, 0.04, 110));
  });

  it('give the woman a cry of her own, half as high again as his', () => {
    const [him, her] = [sound('DEATH'), sound('HER_DEATH')];
    expect([SOUND.HER_DEATH, SOUND.GROAN, SOUND.HER_GROAN]).toEqual([71, 72, 73]);
    expect(pitch(her, 0.04, 30)).toBeGreaterThan(480);
    expect(pitch(her, 0.04, 30)).toBeLessThan(650);
    expect(pitch(her, 0.04, 30) / pitch(him, 0.04, 110)).toBeGreaterThan(1.5);
  });

  it('cut the groans off in the throat: short, loud, then only a breath, lower than the screams', () => {
    // Zero crossings while the voice is on: a breath counts as many as a cry.
    const voiced = (s: Float32Array) => crossings(s.subarray(0.08 * RATE, 0.24 * RATE));
    for (const [n, scream] of [
      ['GROAN', 'DEATH'],
      ['HER_GROAN', 'HER_DEATH'],
    ] as const) {
      const s = sound(n);
      const at = (a: number, b: number) => rms(s.subarray(a * RATE, b * RATE));
      expect(s.length / RATE).toBeLessThan(0.6);
      expect(at(0.05, 0.2)).toBeGreaterThan(0.25);
      expect(at(0.33, 0.4)).toBeLessThan(0.1 * at(0.05, 0.2));
      expect(voiced(s)).toBeLessThan(voiced(sound(scream)));
    }
    expect(voiced(sound('HER_GROAN'))).toBeGreaterThan(voiced(sound('GROAN')));
  });

  it('give the katana three sounds: the shing, the swish of a cut and the zap of a hit', () => {
    const blade = ['SHING', 'SWISH', 'ZAP'] as const;
    expect(blade.map(n => SOUND[n])).toEqual([23, 24, 25]);
    for (const n of blade) {
      const s = sound(n);
      expect(s.every(Number.isFinite)).toBe(true);
      expect(rms(s)).toBeGreaterThan(0.03);
      expect(LOOPED).not.toContain(SOUND[n]);
    }
  });

  it('make the swish short enough that a slash, played at 0.8, is under a third of a second', () => {
    expect(sound('SWISH').length / RATE / 0.8).toBeLessThan(0.33);
  });

  it('make the shing a ring that lasts, over a quick scrape: still loud 150 ms in', () => {
    const s = sound('SHING');
    expect(peak(s.subarray(0.15 * RATE, 0.2 * RATE))).toBeGreaterThan(0.1);
    expect(s.length).toBeGreaterThan(sound('SWISH').length * 1.5);
  });

  it('make the zap a short punch: under a quarter second and loud', () => {
    const z = sound('ZAP');
    expect(z.length / RATE).toBeLessThan(0.25);
    expect(peak(z)).toBeGreaterThan(0.5);
  });

  it('make the step on a wall lighter than on a floor, and the dash stronger than the double jump', () => {
    expect(rms(sound('WALLSTEP'))).toBeLessThan(rms(sound('STEP')) * 0.7);
    expect(rms(sound('DASH'))).toBeGreaterThan(rms(sound('DOUBLE')) * 1.3);
    expect(rms(sound('LAND'))).toBeGreaterThan(rms(sound('JUMP')) * 1.5);
  });
});
