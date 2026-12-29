// The caves' music on the music's bus (Audio.stage()): the calm and the ambush's layer started together and kept in step,
// each brought in and let go by its gain; the clearing's own, started as he first comes out into it.
import { MUSIC_RATE } from '../music';
import { MIX } from './mix';
import type { Tune } from './mix';

export interface Player {
  /** Where the music goes from now on: how loud each layer is, 0 to 1. The same again does nothing. */
  to(want: Readonly<Record<Tune, number>>): void;
}

/** The buffer of a song's `samples`: made as the match loads, before there is a context to play it on. */
export const recorded = (samples: Float32Array): AudioBuffer => {
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: MUSIC_RATE });
  buffer.getChannelData(0).set(samples);
  return buffer;
};

/** Plays the layers into `bus` on `ctx`'s clock, silent until to(). */
export const createPlayer = (
  ctx: BaseAudioContext,
  bus: AudioNode,
  songs: Readonly<Record<Tune, AudioBuffer>>,
): Player => {
  const layer = (tune: Tune) => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(bus);
    const src = ctx.createBufferSource();
    src.buffer = songs[tune];
    src.loop = true;
    src.connect(gain);
    return { src, gain: gain.gain, at: 0, on: false };
  };
  const layers = { calm: layer('calm'), fight: layer('fight'), day: layer('day') };
  const t0 = ctx.currentTime + 0.05;
  for (const l of [layers.calm, layers.fight]) {
    l.src.start(t0);
    l.on = true;
  }
  return {
    to(want) {
      for (const tune of ['calm', 'fight', 'day'] as const) {
        const l = layers[tune];
        const v = want[tune];
        if (v === l.at) {
          continue;
        }
        if (!l.on) {
          l.on = true;
          l.src.start();
        }
        const { gain, rise, fall } = MIX[tune];
        l.gain.setTargetAtTime(v * gain, ctx.currentTime, v > l.at ? rise : fall);
        l.at = v;
      }
    },
  };
};
