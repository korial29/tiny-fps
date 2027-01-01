// Test helper: small measures of a rendered sound and the game's sounds by name, shared by the sfx
// tests.
import { LAYERS } from '../src/client/sfx/layers';
import { RATE } from '../src/client/sfx/synth';
import { SOUND } from '../src/client/sfx/sounds';
import { leapCry } from '../src/client/sfx/cry/render';
import { render } from '../src/client/sfx/render';
import { SHELL_SOUNDS, shellSamples } from '../src/client/sfx/shell/render';
import { GUN_SOUNDS, gunSamples } from '../src/client/sfx/gunshot/render';
import { BOSS_SOUNDS, bossSamples } from '../src/client/sfx/boss/blows/render';
import { DREAD_SOUNDS, dreadSamples } from '../src/client/sfx/boss/dread/render';
import { KAZE_SOUNDS, kazeSamples } from '../src/client/sfx/boss/kaze/render';
import { NIGHT_SOUNDS, nightSamples } from '../src/client/sfx/night/render';
import { JARL_SOUNDS, jarlSamples } from '../src/client/sfx/boss/jarl/render';
import { CAVES_SOUNDS, cavesSamples } from '../src/client/sfx/caves/render';
import { goneSamples } from '../src/client/sfx/halberd/chief/gone';
import { CHIEF_SOUNDS, chiefSamples } from '../src/client/sfx/halberd/chief/render';
import { HALBERD_SOUNDS, halberdSamples } from '../src/client/sfx/halberd/render';
import { MARINE_SOUNDS, marineSamples } from '../src/client/sfx/guns/bank';
import { SABRE_SOUNDS, sabreSamples } from '../src/client/sfx/sabre/render';
import { CROSSBOW_SOUNDS, crossbowSamples } from '../src/client/sfx/crossbow/bank';
import { STORM } from '../src/client/sfx/storm/render';
import { BARGE_SOUNDS, bargeSamples } from '../src/client/sfx/barge/render';

export const peak = (s: Float32Array) => s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

export const rms = (s: Float32Array) => Math.sqrt(s.reduce((m, x) => m + x * x, 0) / s.length);
/**
 * The milliseconds of processor `render` takes: this thread's alone, not its wait for a core, and the
 * least of its runs, `most` at most, done once one is under `limit`. A busy machine slows a run (452 ms
 * by the clock for the Jarl's hunt, 2026-12-25), a render grown too slow fails them all.
 */
export const cpuOf = (render: () => unknown, limit: number, most = 6): number => {
  let least = Infinity;
  for (let k = 0; k < most && least >= limit; k++) {
    const from = process.threadCpuUsage();
    render();
    const { user, system } = process.threadCpuUsage(from);
    least = Math.min(least, (user + system) / 1000);
  }
  return least;
};
/** Zero crossings a second. */
export const crossings = (s: Float32Array) =>
  s.reduce((n, x, i) => n + +(i > 0 && s[i - 1] < 0 !== x < 0), 0) / (s.length / RATE);
/** The sound `id` as played: the crawler's cry is the one survival's chunk banks (sfx/render.ts BANKED). */
export const samplesOf = (id: number) =>
  id === SOUND.CRAWLER_LEAP
    ? leapCry()
    : SHELL_SOUNDS.includes(id)
      ? shellSamples(id)
      : BARGE_SOUNDS.includes(id)
        ? bargeSamples(id)
        : GUN_SOUNDS.includes(id)
          ? gunSamples(id)
          : BOSS_SOUNDS.includes(id)
            ? bossSamples(id)
            : JARL_SOUNDS.includes(id)
              ? jarlSamples(id)
              : DREAD_SOUNDS.includes(id)
                ? dreadSamples(id)
                : KAZE_SOUNDS.includes(id)
                  ? kazeSamples(id)
                  : NIGHT_SOUNDS.includes(id)
                    ? nightSamples(id)
                    : CAVES_SOUNDS.includes(id)
                      ? cavesSamples(id)
                      : MARINE_SOUNDS.includes(id)
                        ? marineSamples(id)
                        : HALBERD_SOUNDS.includes(id)
                          ? halberdSamples(id)
                          : id === SOUND.CHIEF_VANISH
                            ? goneSamples()
                            : CHIEF_SOUNDS.includes(id)
                              ? chiefSamples(id)
                              : SABRE_SOUNDS.includes(id)
                                ? sabreSamples(id)
                                : CROSSBOW_SOUNDS.includes(id)
                                  ? crossbowSamples(id)
                                  : (STORM.find(([k]) => k === id)?.[1]() ?? render(id, LAYERS));
/** The sound by its name in SOUND. */
export const sound = (name: keyof typeof SOUND) => samplesOf(SOUND[name]);
/**
 * The pitch of `s` at `t`: the shortest lag from `lag` on that carries most of the energy, walked
 * up to its top. The shortest, as every other period of a rasp is louder and twice the period
 * matches better.
 */
export const pitch = (s: Float32Array, t: number, lag = 70) => {
  const a = Math.round(t * RATE);
  const c = (l: number) => s.subarray(a, a + 1200).reduce((m, x, i) => m + x * s[a + i + l], 0);
  while (c(lag) < 0.6 * c(0)) {
    lag++;
  }
  while (c(lag + 1) > c(lag)) {
    lag++;
  }
  return RATE / lag;
};
