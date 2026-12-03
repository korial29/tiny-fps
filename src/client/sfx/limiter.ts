// The last stage of the mix: the sounds of a fight add up past full scale, where the browser cuts
// them flat and they crackle. A compressor turns the sum down, a soft clip rounds what slips by.

/** dB over which the sum is turned down, by RATIO: a lone shot and the music stay under it. */
const THRESHOLD = -3;
const RATIO = 20;
/** The soft clip: untouched up to SOFT, rounded towards 1 past it, for inputs up to SPAN. */
const SOFT = 0.8;
const SPAN = 4;

export const softClip = (x: number): number => {
  const v = Math.abs(x);
  return v <= SOFT ? x : Math.sign(x) * (SOFT + (1 - SOFT) * Math.tanh((v - SOFT) / (1 - SOFT)));
};

/** A node into `ctx`'s output through the limiter. */
export const limiter = (ctx: AudioContext): AudioNode => {
  const c = ctx.createDynamicsCompressor();
  c.threshold.value = THRESHOLD;
  c.knee.value = 0;
  c.ratio.value = RATIO;
  c.attack.value = 0.002;
  c.release.value = 0.15;
  // The node adds a make-up gain of its own, 0.6 of what it takes off a full-scale sound (the Web
  // Audio spec): taken back here, so that a quiet sound keeps its level.
  const trim = ctx.createGain();
  trim.gain.value = 10 ** ((0.6 * THRESHOLD * (1 - 1 / RATIO)) / 20) / SPAN;
  const clip = ctx.createWaveShaper();
  // 4097 points: one falls on 0, so silence stays silent.
  clip.curve = Float32Array.from({ length: 4097 }, (_, i) => softClip(SPAN * (i / 2048 - 1)));
  c.connect(trim).connect(clip).connect(ctx.destination);
  return c;
};
