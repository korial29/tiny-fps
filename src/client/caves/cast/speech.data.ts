// The face of the guards' chief as he says "End of the road, convict. The Dictator wants you dead." (speech.ts; the user,
// 2026-12-30: his mouth must move). Set by hand on the sound's own waveform: seconds of WORDS' `set`, a few hundredths ahead of
// each sound as lips are.
import { CH } from '../../face/features';
import type { Key } from './track';

/** When his face is played, seconds from the voice's first sample (sfx/caves/mix.ts THREATENS.at in the scene): from just before the cut to it to the scene's end; its own expressions, otherwise. */
export const PLAYED = [-0.36, 4.6];

/**
 * Each word, seconds from the voice's first sample: its start, the middle of the vowel it leans on, its end. `set`: in the
 * recording the keys below were set on, never to be moved without them. `heard`: in the one played; a new recording
 * (scripts/guard.py) moves these alone, and every key goes with them.
 */
export const WORDS: readonly {
  word: string;
  set: readonly [from: number, vowel: number, to: number];
  heard: readonly [from: number, vowel: number, to: number];
}[] = [
  { word: 'End', set: [0.03, 0.07, 0.17], heard: [0.03, 0.07, 0.17] },
  { word: 'of', set: [0.17, 0.2, 0.3], heard: [0.17, 0.2, 0.3] },
  { word: 'the', set: [0.3, 0.34, 0.38], heard: [0.3, 0.34, 0.38] },
  { word: 'road,', set: [0.38, 0.54, 0.88], heard: [0.38, 0.54, 0.88] },
  { word: 'convict.', set: [0.88, 1, 1.52], heard: [0.88, 1, 1.52] },
  { word: 'The', set: [1.93, 1.98, 2], heard: [1.93, 1.98, 2] },
  { word: 'Dictator', set: [2, 2.36, 2.61], heard: [2, 2.36, 2.61] },
  { word: 'wants', set: [2.61, 2.76, 3], heard: [2.61, 2.76, 3] },
  { word: 'you', set: [3, 3.06, 3.12], heard: [3, 3.06, 3.12] },
  { word: 'dead.', set: [3.12, 3.27, 3.64], heard: [3.12, 3.27, 3.64] },
];

/** The channels he speaks with (face/features.ts CH), each by its own keys: none goes with another. */
export const SPEAKS: readonly (readonly [ch: number, keys: readonly Key[]])[] = [
  // Contained: he hardly opens but on the vowels he leans on, "road", "con-", "-ta-", "wants", "dead".
  [
    CH.JAW,
    [
      [-0.12, 0],
      [-0.02, 0.1],
      [0.06, 0.42],
      [0.14, 0.13],
      [0.19, 0.2],
      [0.26, 0.04],
      [0.33, 0.18],
      [0.41, 0.12],
      [0.52, 0.52],
      [0.62, 0.42],
      [0.75, 0.12],
      [0.83, 0.08],
      [0.9, 0.15],
      [0.99, 0.6],
      [1.07, 0.2],
      [1.15, 0.03],
      [1.21, 0.22],
      [1.3, 0.12],
      [1.4, 0.07],
      [1.52, 0.03],
      [1.62, 0],
      [1.86, 0],
      [1.93, 0.08],
      [1.98, 0.17],
      [2.02, 0.08],
      [2.09, 0.27],
      [2.18, 0.13],
      [2.26, 0.07],
      [2.35, 0.47],
      [2.45, 0.17],
      [2.51, 0.08],
      [2.58, 0.25],
      [2.66, 0.06],
      [2.75, 0.55],
      [2.85, 0.2],
      [2.93, 0.06],
      [3.04, 0.13],
      [3.14, 0.09],
      [3.25, 0.5],
      [3.35, 0.4],
      [3.48, 0.12],
      [3.6, 0.05],
      [3.74, 0],
    ],
  ],
  // The lips off the teeth: on the hard sounds, the teeth nearly shut behind them.
  [
    CH.GRIT,
    [
      [-0.1, 0],
      [0.07, 0.25],
      [0.15, 0.42],
      [0.26, 0.12],
      [0.41, 0.08],
      [0.55, 0.05],
      [0.77, 0.36],
      [0.9, 0.5],
      [1, 0.2],
      [1.08, 0.42],
      [1.15, 0.14],
      [1.23, 0.52],
      [1.4, 0.66],
      [1.51, 0.3],
      [1.62, 0],
      [1.87, 0],
      [2.01, 0.34],
      [2.1, 0.28],
      [2.26, 0.55],
      [2.37, 0.4],
      [2.51, 0.36],
      [2.65, 0],
      [2.76, 0.1],
      [2.93, 0.6],
      [3.04, 0.05],
      [3.14, 0.36],
      [3.27, 0.5],
      [3.5, 0.62],
      [3.62, 0.25],
      [3.76, 0],
    ],
  ],
  // Round on "r", the end of "road", "w" and "you".
  [
    CH.PUCKER,
    [
      [0.3, 0],
      [0.42, 0.45],
      [0.53, 0.2],
      [0.69, 0.8],
      [0.8, 0.1],
      [0.98, 0.25],
      [1.1, 0],
      [2.53, 0],
      [2.66, 0.95],
      [2.77, 0.3],
      [2.88, 0],
      [2.95, 0.25],
      [3.06, 0.85],
      [3.17, 0.1],
      [3.27, 0],
    ],
  ],
  // Shut hard before he speaks, on each "v", in the pause and once he is done.
  [
    CH.PRESS,
    [
      [-0.2, 0.45],
      [-0.06, 0],
      [0.18, 0],
      [0.26, 0.4],
      [0.33, 0],
      [1.08, 0],
      [1.15, 0.45],
      [1.21, 0],
      [1.56, 0],
      [1.72, 0.7],
      [1.84, 0.5],
      [1.92, 0],
      [3.68, 0],
      [3.96, 0.85],
      [4.5, 0.6],
    ],
  ],
  [
    CH.FROWN,
    [
      [-0.2, 0.45],
      [0.1, 0.2],
      [0.6, 0.12],
      [1.2, 0.35],
      [1.68, 0.62],
      [2, 0.3],
      [2.4, 0.15],
      [3.2, 0.3],
      [3.9, 0.7],
      [4.5, 0.5],
    ],
  ],
  [
    CH.SNEER,
    [
      [0, 0.08],
      [0.86, 0.1],
      [1.02, 0.36],
      [1.3, 0.55],
      [1.66, 0.28],
      [1.95, 0.1],
      [2.38, 0.24],
      [2.8, 0.16],
      [3.24, 0.5],
      [3.55, 0.62],
      [4.2, 0.22],
    ],
  ],
  // His brow comes down on "convict", eases, and again on "dead".
  [
    CH.BROW_DOWN,
    [
      [-0.3, 0.9],
      [0.12, 0.66],
      [0.8, 0.5],
      [0.97, 1.3],
      [1.28, 1.45],
      [1.74, 1.2],
      [2.14, 0.72],
      [2.42, 0.85],
      [2.95, 1.05],
      [3.22, 1.42],
      [3.8, 1.25],
      [4.5, 1.05],
    ],
  ],
  // Lifted a little for what he announces: the road's end, whose will it is.
  [
    CH.BROW_UP,
    [
      [0.05, 0],
      [0.56, 0.42],
      [0.78, 0.34],
      [0.94, 0],
      [1.98, 0],
      [2.34, 0.5],
      [2.64, 0.16],
      [3.1, 0],
    ],
  ],
  [
    CH.SQUINT,
    [
      [0, 0.12],
      [0.84, 0.1],
      [1.09, 0.42],
      [1.8, 0.3],
      [2.28, 0.08],
      [3.02, 0.2],
      [3.31, 0.46],
      [4.4, 0.24],
    ],
  ],
  [
    CH.TENSE,
    [
      [0.2, 0.35],
      [0.9, 0.3],
      [1.16, 0.78],
      [1.9, 0.55],
      [2.33, 0.3],
      [3.34, 0.8],
      [4.3, 0.5],
    ],
  ],
];

/** When he blinks: in the pause, and once it is said. */
export const BLINKS = [1.63, 3.98];

/** His head's own way over his body's, degrees: up, to his right, tipped over his left shoulder. It goes down on "convict" and "dead". */
export const NODS: readonly Key[] = [
  [-0.3, 0, 0, 0],
  [0.1, 0.5, 0.3, 0.2],
  [0.55, 1.4, -0.3, -0.5],
  [0.84, 2, -0.5, -0.8],
  [1.03, -2.6, 0.5, 1.7],
  [1.22, -1.8, 0.8, 2.9],
  [1.7, -1, 0.7, 3.3],
  [2.08, 0.4, 0.1, 2.2],
  [2.37, 1.7, -0.8, 0.3],
  [2.74, -0.7, -0.2, -0.9],
  [3.02, 0.2, 0.1, -1.1],
  [3.27, -3, 0.5, 0.1],
  [3.5, -2.2, 0.7, 1],
  [4.4, -0.4, 0.2, 0.4],
];

/** What never holds still under it: [the channel, how far, times a second]; his head, degrees and times a second. */
export const STRAYS: readonly (readonly [ch: number, by: number, hz: number])[] = [
  [CH.BROW_DOWN, 0.06, 1.3],
  [CH.SQUINT, 0.04, 0.9],
  [CH.TENSE, 0.06, 1.7],
  [CH.SNEER, 0.04, 1.1],
];
export const SWAYS = { by: 0.45, hz: 0.8 };
