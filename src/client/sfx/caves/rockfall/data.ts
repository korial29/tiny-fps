// CAVES_ROCKFALL in numbers (the user, 2026-12-31): the charge that blows the way out of the gorge, the rock that comes down in
// it and shuts it behind the player, the last stones, the dust. One sound of 3 s or so, played at the place it falls:
// `audio.play(SOUND.CAVES_ROCKFALL, at)` on the blast's own frame; what is drawn falls by ROCKS and BURIED, seconds after it.
import type { Blow } from '../../katana/forge';
import type { Room } from '../data';

/** Seconds from the blast to the first rocks on the ground; to the pile that shuts the way. */
export const ROCKS = 0.32;
export const BURIED = 1.5;

/** The blast: a crack, then a deep push that sinks. Next to 1 in all, so that forge() leaves it clean. */
export const BLAST: Blow = {
  air: [
    [3200, 1900, 500, 0.5, 0, 0.001, 0.3, 2.6, 0.4],
    [520, 300, 70, 0.6, 0, 0.004, 1.2, 2.4, 0.3],
  ],
  steel: [
    [74, -1.1, 0, 0.004, 1.2, 0.7],
    [141, -1.8, 0, 0.002, 0.5, 0.25],
  ],
};
/** The ground under it all, from the first rocks to the pile at rest. */
export const RUMBLE: Blow = {
  air: [
    [60, 95, 55, 0.7, 0.2, 0.45, 1.9, 2, 0.5],
    [170, 240, 120, 0.8, 0.25, 0.4, 1.5, 1.1, 0.7],
  ],
  steel: [],
};
/** The dust that settles and the grit that runs down the pile. */
export const DUST: Blow = {
  air: [
    [900, 2300, 1400, 0.5, 0.5, 1.2, 2.4, 0.5, 0.2],
    [3400, 4300, 3000, 0.9, 1.1, 0.8, 2.4, 0.36, 0.9],
  ],
  steel: [],
};

/** A rock that lands: seconds after the blast, its tone in Hz (the lower the bigger), its strength. */
export type Rock = readonly [late: number, hz: number, vol: number];
/** The big ones, each heard: the first, the slabs that shut the way, then the last two stones, small, one after the other. */
export const BIG: readonly Rock[] = [
  [ROCKS, 128, 0.7],
  [0.52, 92, 0.85],
  [0.71, 150, 0.6],
  [0.88, 76, 1],
  [1.12, 118, 0.75],
  [1.29, 171, 0.5],
  [BURIED, 66, 0.95],
  [1.83, 205, 0.4],
  [2.31, 235, 0.46],
  [2.42, 330, 0.2],
  [2.74, 310, 0.34],
  [2.82, 460, 0.15],
];
/** The small ones among them: how many, from when to when (thickest early), their tones and the strongest of them. */
export const SMALL = { many: 60, from: 0.36, to: 2.5, low: 260, high: 1500, vol: 0.32 };
/** How a rock sounds: its dull modes over its tone (ratio, share), how long the biggest rings, seconds; its crunch's place over its tone, and share. */
export const STONE = {
  modes: [
    [1, 0.7],
    [1.73, 0.4],
    [2.61, 0.22],
  ],
  rings: 0.1,
  crunch: { times: 6, q: 0.5, share: 3.2, dies: 0.04 },
} as const;
/** The rocks' level against the blast's: it is the loudest of all. */
export const UNDER = 0.42;
/** Seconds it lasts in all, its last ones fading out. */
export const LASTS = { secs: 3.5, fades: 0.5 };
/** The cliffs round the plain send it back, dull. */
export const OUTSIDE: Room = { secs: 1.3, wet: 0.3, dull: 0.3 };
