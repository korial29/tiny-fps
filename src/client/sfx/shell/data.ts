// The landing's shell fire heard (issue #964, the user, 2026-12-19: synthesised like the game's
// other sounds, no recording): each sound's voices (synth.ts Voice), in the order of SOUND. The
// figures are the main session's, on the user's delegation the same day.
import type { Voice } from '../synth';

/**
 * SHELL_WHISTLE: a shell coming down on its mark, SHELL_WARN (1.5 s) long: a sine rising half an
 * octave a second from 900 Hz with its octave, a breath of air over it, swelling to the hit.
 */
export const WHISTLE: Voice[] = [
  [2, 900, 0.5, 1.25, 0.15, 0.08, 0.004, 1, 0, 1, 0.55],
  [2, 1810, 0.5, 1.25, 0.15, 0.08, 0.004, 1, 0, 1, 0.14],
  [3, 2400, 0.4, 1.25, 0.15, 0.08, 0, 0.15, 0, 1, 0.3],
];

/**
 * SHELL_BLAST: heavier than a rocket's: a crack, a boom diving into the sub-bass, a long roll of
 * low noise, and the sand raining back, a hiss that comes a moment late.
 */
export const BLAST: Voice[] = [
  [3, 2500, -3, 0.001, 0.03, 0.25, 0, 0.45, 0, 1, 0.8],
  [2, 70, -1.5, 0.001, 0.1, 0.8, 0, 1, 0, 1, 1],
  [2, 34, -0.4, 0.004, 0.15, 1.3, 0, 1, 0, 1, 0.9],
  [3, 600, -1.1, 0.005, 0.15, 1.2, 0, 0.1, 0, 1, 1.2],
  [3, 4000, -0.6, 0.05, 0.1, 0.9, 0, 0.3, 0, 1, 0.35, 0.12],
];

/** SHELL_RING: the ears ringing near a blast: two high sines a beat apart, fading over 2 s. */
export const RING: Voice[] = [
  [2, 3800, -0.05, 0.02, 0.4, 1.5, 0.002, 1, 0, 1, 0.45],
  [2, 3870, -0.05, 0.02, 0.4, 1.5, 0.002, 1, 0, 1, 0.2],
];
