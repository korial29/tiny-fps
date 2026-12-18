// The radio's sound: how a line over a headset is banded, clipped and squelched (audio.ts emit()).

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
