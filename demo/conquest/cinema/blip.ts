// The typewriter's blip (the user, 2026-12-16): a short square wave as in the 8-bit consoles,
// synthesised at run time (synth.ts), a slightly different pitch each time, at the game's
// effects volume (the events bus and the master of the Options menu's mix), silent when muted.
import { LEVELS, gain, savedMute } from '../../../src/client/sfx/audio';
import { RATE, synth } from '../../../src/client/sfx/synth';
import type { Voice } from '../../../src/client/sfx/synth';

/** Square, 1 320 Hz falling a little, 2 ms in, 14 ms held, 24 ms out, slightly filtered. */
const BLIP: Voice = [0, 1320, -1.5, 0.002, 0.014, 0.024, 0, 0.6, 0, 1, 0.5];
/** The events' bus, in LEVELS' order, and the master. */
const EVENTS = 5;
const MASTER = 7;
/** The pitch's spread either way, as a playback rate. */
const SPREAD = 0.07;

/** The blip's gain: the effects' level, or 0 when the game's sound is muted. */
export const blipLevel = (): number => (savedMute() ? 0 : gain(LEVELS[EVENTS] + LEVELS[MASTER]));

export const createBlip = () => {
  let ctx: AudioContext | undefined;
  let buffer: AudioBuffer | undefined;
  return {
    play() {
      const level = blipLevel();
      if (!level) {
        return;
      }
      try {
        ctx ??= new AudioContext();
        if (ctx.state == 'suspended') {
          void ctx.resume();
        }
        if (!buffer) {
          const samples = synth(BLIP, 1);
          buffer = ctx.createBuffer(1, samples.length, RATE);
          buffer.getChannelData(0).set(samples);
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = 1 + (Math.random() * 2 - 1) * SPREAD;
        const g = ctx.createGain();
        g.gain.value = level;
        src.connect(g).connect(ctx.destination);
        src.start();
      } catch {
        // No Web Audio: the text types in silence.
      }
    },
    destroy() {
      void ctx?.close().catch(() => {});
      ctx = undefined;
      buffer = undefined;
    },
  };
};
