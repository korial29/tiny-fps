// The radio's sound: how a line over a headset is banded, clipped and squelched (audio.ts emit() and radio()).

/** dB a line over the radio gains: the clip and the narrow band take its body, so it needs more to be heard. */
export const RADIO = 6;
/** The radio's band, Hz: what a headset's speaker gives of a voice. */
export const BAND = [500, 2800];
/** How hard the radio's amplifier clips a voice: its gain into the soft clip. */
const DRIVE = 8;
/** The soft clip's curve, tanh of the driven input, peak for peak. */
export const CLIP = Float32Array.from({ length: 257 }, (_, i) => {
  const x = i / 128 - 1;
  return Math.tanh(DRIVE * x) / Math.tanh(DRIVE);
});
/** Seconds of squelch before a radio line and after it, its loudness and the hiss's under the line. */
export const SQUELCH = [0.08, 0.14, 0.35, 0.06];

/**
 * `head` through the radio's amplifier, then its band (a high-pass and a low-pass at BAND): the
 * amplifier, which the squelch's noise also goes into, and the band's last node.
 */
export const banded = (ctx: BaseAudioContext, head: AudioNode): [WaveShaperNode, AudioNode] => {
  const shaper = ctx.createWaveShaper();
  shaper.curve = CLIP;
  let end: AudioNode = head.connect(shaper);
  for (const [type, hz] of [
    ['highpass', BAND[0]],
    ['lowpass', BAND[1]],
  ] as const) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    end = end.connect(f);
  }
  return [shaper, end];
};

/**
 * The squelch and the hiss of a radio line of `len` seconds: white `noise` through the same
 * amplifier `shaper`, loud at the two ends. Returns when the voice starts, after the first burst.
 */
export const squelched = (
  ctx: BaseAudioContext,
  shaper: AudioNode,
  noise: AudioBuffer,
  len: number,
): number => {
  const [pre, post, loud, low] = SQUELCH;
  const t = ctx.currentTime;
  const n = ctx.createBufferSource();
  n.buffer = noise;
  n.loop = true;
  const g = ctx.createGain();
  g.gain.value = loud;
  g.connect(shaper);
  g.gain.setValueAtTime(low, t + pre);
  g.gain.setValueAtTime(loud, t + pre + len);
  n.connect(g);
  n.start(t);
  n.stop(t + pre + len + post);
  return t + pre;
};
