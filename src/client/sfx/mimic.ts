// How a Hunter says back what he heard (audio.ts emit()): his victim's line deeper, ring-modulated,
// its first syllable stuttered.
import type { Clip } from './audio';

/**
 * A Hunter's mimicry: the speed (and so the pitch) of the line, the ring modulator's Hz and its
 * share of the mix, and the stutter: the seconds of the line's start said before it, and how often.
 */
export const MIMIC = { rate: 0.74, ring: 48, wet: 0.65, stutter: 0.13, times: 2 };

/**
 * `src` through the mimic's chain: its last node, the seconds the stutter adds before the line
 * `clip`, and what starts the stutter at a time.
 */
export const mimicked = (ctx: BaseAudioContext, src: AudioBufferSourceNode, clip?: Clip) => {
  const rate = src.playbackRate.value;
  const lead = clip ? (MIMIC.times * MIMIC.stutter) / rate : 0;
  const part = (to: AudioNode, volume: number) => {
    const g = ctx.createGain();
    g.gain.value = volume;
    g.connect(to);
    return g;
  };
  // Half dry, half ring-modulated: the voice times a sine, its sidebands a metallic, alien buzz.
  const head = ctx.createGain();
  const ring = ctx.createGain();
  ring.gain.value = 0;
  const osc = ctx.createOscillator();
  osc.frequency.value = MIMIC.ring;
  osc.connect(ring.gain);
  osc.start();
  osc.stop(ctx.currentTime + 1 + lead + (clip?.[1] ?? src.buffer!.duration) / rate);
  const dry = part(head, 1 - MIMIC.wet);
  ring.connect(part(head, 2 * MIMIC.wet));
  /** The stuttered starts: sources of their own, into the same chain. */
  const bits = Array.from({ length: clip ? MIMIC.times : 0 }, () => {
    const s = ctx.createBufferSource();
    s.buffer = src.buffer;
    s.playbackRate.value = rate;
    return s;
  });
  for (const s of [src, ...bits]) {
    s.connect(dry);
    s.connect(ring);
  }
  return {
    head,
    lead,
    stutter: (t: number) =>
      bits.forEach((s, i) => s.start(t + (i * MIMIC.stutter) / rate, clip![0], MIMIC.stutter)),
  };
};
