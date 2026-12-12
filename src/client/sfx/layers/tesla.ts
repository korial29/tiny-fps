import type { Voice } from '../synth';

/** The seconds the snarl's loop lasts, as the hum's and the buzz's (2.1 s, seamed to 2). */
const LOOP = 2.1;
/**
 * Where the snarl's own snaps fall in its loop, in seconds: uneven, so that a listener does not
 * hear the loop come round; with the own random TESLA_SNAP over them (frame/own.ts).
 */
const SNAPS = [0.13, 0.41, 0.58, 0.97, 1.22, 1.31, 1.55, 1.83];

/**
 * LAYERS from TESLA_CRACK on: the Tesla gun as powerful lightning (the user, 2026-12-12). The
 * bolt strikes with a thunder crack, growls while it holds (BUZZ, and TESLA_SNARL faded in over it
 * as it grips and heats), snaps at random, clacks as it grips a foe, and dies away in a hiss and a
 * rumble. render() sums the voices through tanh: the loud ones are saturated on purpose.
 */
export const TESLA: Voice[][] = [
  // TESLA_CRACK, the bolt going out: a white-noise crack gone in 70 ms, a tearing crackle after it,
  // and a thunderclap close by under them: a sine thump diving from 90 Hz, a sub at 45 and a
  // low-passed rumble rolling off over half a second.
  [
    [3, 22000, 0, 0.0005, 0.008, 0.06, 0, 1, 0, 1, 0.9],
    [3, 6000, -2, 0.001, 0.02, 0.15, 0.9, 0.7, 0, 1, 0.5, 0.01],
    [2, 90, -2.5, 0.002, 0.04, 0.5, 0, 1, 0, 1, 0.9],
    [2, 45, -1, 0.003, 0.1, 0.5, 0, 1, 0, 1, 0.6],
    [3, 400, -1, 0.01, 0.1, 0.55, 0, 0.08, 0, 1, 1.4, 0.02],
  ],
  // TESLA_SNARL, held, to loop: the growl's harsh edge. A saw at 55 Hz and a square 2 Hz off it,
  // brighter (less low-passed) than BUZZ's, a coarse crackle over them, and eight sharp snaps.
  // Within a loop's bed (rms under 0.4, peak under 1.1: render.test.ts), as BUZZ.
  [
    [1, 55, 0, 0.001, LOOP, 0.001, 0.05, 0.8, 0, 1, 0.45],
    [0, 57, 0, 0.001, LOOP, 0.001, 0, 0.6, 0, 1, 0.3],
    [3, 2500, 0, 0.001, LOOP, 0.001, 0.9, 1, 0, 1, 0.22],
    ...SNAPS.map((t, i): Voice => [
      3,
      18000,
      0,
      0.0005,
      0.003,
      0.03,
      0,
      1,
      0,
      1,
      0.7 + 0.04 * i,
      t,
    ]),
  ],
  // TESLA_SNAP, one sharp snap over the growl: a click of white noise, a crackle falling under it
  // and a short high ping diving, driven into tanh (the user, 2026-12-12: clearly louder).
  [
    [3, 18000, 0, 0.0005, 0.006, 0.03, 0, 1, 0, 1, 1.6],
    [3, 3000, -3, 0.0005, 0.008, 0.045, 0.9, 0.8, 0, 1, 1],
    [2, 2200, -6, 0.0005, 0, 0.035, 0, 1, 0, 1, 0.5],
  ],
  // TESLA_CLACK, the bolt gripping a foe: a hard click, a square chirp falling from 1.8 kHz, a
  // buzzing knock at 220 Hz and a sizzle after them.
  [
    [3, 20000, 0, 0.0005, 0.004, 0.02, 0, 1, 0, 1, 0.9],
    [0, 1800, -5, 0.0005, 0.01, 0.06, 0, 0.6, 0, 1, 0.5],
    [1, 220, -2, 0.001, 0.03, 0.08, 0.5, 0.6, 0, 1, 0.6],
    [3, 5000, 0, 0.001, 0.02, 0.08, 0.9, 0.9, 0, 1, 0.4, 0.015],
  ],
  // TESLA_TAIL, the bolt let go: the ozone's hiss, a rumble of low-passed noise and a 55 Hz sine
  // sinking under it, dying over 0.9 s, and a last few crackles at the start.
  [
    [3, 16000, -0.5, 0.005, 0.05, 0.8, 0, 0.6, 0, 1, 0.45],
    [3, 300, -1, 0.02, 0.1, 0.75, 0, 0.06, 0, 1, 1.4],
    [2, 55, -1.2, 0.01, 0.05, 0.7, 0.1, 1, 0, 1, 0.5],
    [3, 4000, -2, 0.001, 0, 0.12, 0.9, 0.8, 0, 1, 0.35, 0.05],
  ],
];
