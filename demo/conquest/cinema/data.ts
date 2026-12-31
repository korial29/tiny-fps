// Where the story pictures move (the user, 2026-12-16: a few animated pixels, subtle), in the
// pictures' own pixels (480 x 180, scripts/art/conquest), read off the exported pictures. Each
// region names its kind of motion (motion.ts); the pixels it moves are picked by colour inside it.
import type { Act } from './actors';
import type { Region } from './motion';
import { NIGHT } from './night';

/** The width the regions below are laid out at: a picture drawn bigger (the realistic pilot at
 * 960 x 360, the user, 2026-12-19) has them scaled to its own width (picture.ts). */
export const LAYOUT_W = 480;

/** The arena's stands, the same in the intros and the lost conquest: the crowd shifts. */
const STANDS: Region = {
  kind: 'crowd',
  x: 0,
  y: 8,
  w: 480,
  h: 88,
  // A patch of stands with no one in front: the crowd's colours.
  sample: { x: 0, y: 55, w: 40, h: 40 },
};
/** The Terran intro's, on the user's picture of 2026-12-28: clear of the marines, their rifles, the
 * throne and its banners. */
const TERRAN_STANDS: readonly Region[] = [
  { x: 0, y: 8, w: 52, h: 88 },
  { x: 52, y: 8, w: 90, h: 24 },
  { x: 146, y: 8, w: 30, h: 88 },
  { x: 301, y: 8, w: 179, h: 80 },
  { x: 432, y: 88, w: 48, h: 8 },
].map(r => ({ ...STANDS, ...r }));
/** The Hyoko intro's, on the user's picture of 2026-12-28: clear of the arch, the archer's bow, the
 * flying stones and the throne. */
const HYOKO_STANDS: readonly Region[] = [
  { x: 0, y: 8, w: 46, h: 88 },
  { x: 150, y: 62, w: 16, h: 34 },
  { x: 166, y: 8, w: 8, h: 88 },
  { x: 301, y: 8, w: 179, h: 84 },
].map(r => ({ ...STANDS, ...r }));
/** The Krigare intro's, on the user's picture of 2026-12-28: clear of the hunters, their claws and the
 * skull totems. */
const KRIGARE_STANDS: readonly Region[] = [
  { x: 0, y: 8, w: 38, h: 88 },
  { x: 138, y: 8, w: 38, h: 62 },
  { x: 301, y: 8, w: 179, h: 54 },
  { x: 336, y: 62, w: 28, h: 20 },
  { x: 420, y: 62, w: 60, h: 34 },
].map(r => ({ ...STANDS, ...r }));
/** The Dictator's beams down to the three fighters, the halo of his throne and the rings. */
const BEAMS: Region = { kind: 'glow', x: 0, y: 0, w: 480, h: 180 };

/** The landing's storm, the same behind the three mentors: the lightning over the coast, the sunbeam on the bunkers, the rain. */
const LANDING: readonly Region[] = [
  { kind: 'flash', x: -28, y: 0, w: 128, h: 92 },
  { kind: 'pulse', x: 112, y: 24, w: 104, h: 66 },
  { kind: 'rain', x: 0, y: 0, w: 480, h: 180 },
];

export const MOTION: Readonly<Record<string, readonly Region[]>> = {
  'intro-terran': [...TERRAN_STANDS, BEAMS],
  'intro-hyoko': [...HYOKO_STANDS, BEAMS],
  'intro-krigare': [...KRIGARE_STANDS, BEAMS],
  // The two torches on the walls.
  'advisor-krigare': [
    { kind: 'flicker', x: 40, y: 18, w: 20, h: 26 },
    { kind: 'flicker', x: 420, y: 18, w: 20, h: 26 },
  ],
  // The holo-globe on the desk and its beam.
  'advisor-terran': [{ kind: 'scan', x: 163, y: 90, w: 62, h: 80 }],
  // The candle's flame by the scroll, clear of its wax (the user's picture, 2026-12-24).
  'advisor-hyoko': [{ kind: 'flicker', x: 199, y: 101, w: 11, h: 13 }],
  // The briefings' scenes (scripts/art/conquest/assault.py and the others): their fires, the low
  // sun, the flare, the rift.
  // The low sun behind our flag, the camp fire and the explosion's on the slope, on the user's
  // picture (2026-12-24).
  'briefing-assault': [
    { kind: 'pulse', x: 30, y: 52, w: 68, h: 68, round: true },
    { kind: 'flicker', x: 342, y: 133, w: 19, h: 18 },
    { kind: 'flicker', x: 252, y: 94, w: 23, h: 24 },
  ],
  // The sun of the user's picture (2026-12-24), its glow alone: the disc is white already.
  'briefing-frontier': [{ kind: 'pulse', x: 376, y: 28, w: 56, h: 56, round: true, pale: true }],
  // The flare, the two fires and the explosion's, on the user's picture (2026-12-24).
  'briefing-defence': [
    { kind: 'pulse', x: 292, y: 0, w: 52, h: 52, round: true },
    { kind: 'flicker', x: 207, y: 92, w: 15, h: 13 },
    { kind: 'flicker', x: 466, y: 97, w: 14, h: 13 },
    { kind: 'flicker', x: 127, y: 105, w: 23, h: 21 },
  ],
  // On the user's picture (2026-12-24): the barrel, the four fires on the barricade and the larger torches,
  // in patches clear of the lit faces, the windows and the neon. The torch under the banner licks by itself.
  'briefing-uprising': (
    [
      [20, 127, 21, 32],
      [133, 132, 16, 20],
      [139, 125, 4, 7],
      [222, 143, 14, 16],
      [294, 135, 12, 18],
      [301, 127, 4, 8],
      [306, 140, 5, 10],
      [417, 141, 13, 17],
      [423, 135, 5, 6],
      [51, 117, 7, 8],
      [98, 116, 5, 9],
      [115, 114, 9, 13],
      [154, 115, 4, 6],
      [220, 115, 5, 6],
      [240, 117, 10, 11],
      [252, 107, 5, 11],
      [328, 113, 7, 8],
      [355, 113, 4, 7],
      [393, 115, 5, 6],
      [400, 116, 7, 11],
      [431, 113, 6, 7],
      [454, 115, 11, 12],
    ] as const
  ).map(([x, y, w, h]) => ({ kind: 'flicker', x, y, w, h, ember: true })),
  'briefing-landing': LANDING,
  'briefing-landing-krigare': LANDING,
  'briefing-landing-hyoko': LANDING,
  // The rift on the user's picture (2026-12-24), in patches clear of the two xenos inside it and of the
  // one running below.
  'briefing-raid': [
    { kind: 'pulse', x: 92, y: 92, w: 26, h: 36, lift: true },
    { kind: 'pulse', x: 118, y: 92, w: 15, h: 22, lift: true },
    { kind: 'pulse', x: 133, y: 92, w: 25, h: 33, lift: true },
    { kind: 'pulse', x: 158, y: 92, w: 18, h: 22, lift: true },
    { kind: 'pulse', x: 176, y: 92, w: 18, h: 38, lift: true },
  ],
  // On the user's picture (2026-12-24): the stands clear of the Dictator and his balcony, and the torches.
  lost: [
    ...[
      { x: 0, y: 18, w: 178, h: 78 },
      { x: 303, y: 18, w: 177, h: 78 },
    ].map(r => ({ ...STANDS, ...r })),
    ...[74, 162, 308, 396].map(x => ({ kind: 'flicker', x, y: 3, w: 10, h: 9 }) as const),
  ],
  // The light through the gates, and the throne room beyond.
  palace: [{ kind: 'pulse', x: 150, y: 0, w: 180, h: 180 }],
  // The victories (scripts/art/conquest/victory_*.py). The Terran's, on the user's picture (2026-12-24): the
  // crowd in both stands, the fireworks over them and the gold sun over the throne.
  'victory-terran': [
    { kind: 'crowd', x: 0, y: 74, w: 84, h: 46, sample: { x: 0, y: 80, w: 50, h: 32 } },
    { kind: 'crowd', x: 419, y: 78, w: 61, h: 56, sample: { x: 440, y: 90, w: 38, h: 32 } },
    { kind: 'flicker', x: 50, y: 14, w: 36, h: 56 },
    { kind: 'flicker', x: 425, y: 46, w: 25, h: 30 },
    { kind: 'pulse', x: 212, y: 0, w: 62, h: 40 },
  ],
  // The Hyoko's, on the user's picture (2026-12-24): the stands on the left, the fireworks on either
  // side, the gold sun over the throne, and a light that runs along the raised blade.
  'victory-hyoko': [
    { kind: 'crowd', x: 0, y: 68, w: 40, h: 44, sample: { x: 0, y: 76, w: 40, h: 34 } },
    { kind: 'flicker', x: 50, y: 14, w: 36, h: 66 },
    { kind: 'flicker', x: 425, y: 54, w: 22, h: 44 },
    { kind: 'pulse', x: 206, y: 0, w: 70, h: 40 },
    { kind: 'scan', x: 308, y: 0, w: 56, h: 39 },
  ],
  // The Krigare's, on the user's picture (2026-12-24): the crowd in both stands, the left one in two so the
  // hunter's spear before it stays whole, the fireworks and what shows of the gold sun.
  'victory-krigare': [
    { kind: 'crowd', x: 0, y: 76, w: 48, h: 54, sample: { x: 0, y: 84, w: 60, h: 40 } },
    { kind: 'crowd', x: 48, y: 100, w: 43, h: 30, sample: { x: 0, y: 84, w: 60, h: 40 } },
    { kind: 'crowd', x: 418, y: 78, w: 62, h: 54, sample: { x: 440, y: 90, w: 38, h: 32 } },
    { kind: 'flicker', x: 53, y: 13, w: 31, h: 48 },
    { kind: 'flicker', x: 426, y: 55, w: 20, h: 22 },
    { kind: 'pulse', x: 208, y: 0, w: 64, h: 28 },
  ],
};

/**
 * The figures that move on a picture, the scenery frozen (the user, 2026-12-21: the most economical
 * animation, just to strengthen the action; piloted on the assault, then the Krigare's victory),
 * in the order they are drawn, under their names in the picture's cels (story/<name>-actors.ts).
 * Each has its own pace, its own place in the cycle and its own bursts, so no two move together.
 */
export const ACTING: Readonly<Record<string, readonly Act[]>> = {
  'briefing-infiltration': NIGHT,
  'briefing-assault': [
    // The two flags (the user, 2026-12-21), a wave running down the cloth in six poses: the
    // rival's on the tower, higher in the wind, and ours by the trench.
    { who: 'colours', run: { rate: 6, from: 2.2 } },
    { who: 'banner', run: { rate: 5, from: 0 } },
    // The fort's: its right gun slit, then the two men on the wall walk. The left slit no longer
    // fires (the user, 2026-12-24): the smoke hides it, its flash seemed to come from bare wall.
    { who: 'port', fire: { slot: 43, shots: 2, gap: 4, seed: 2 } },
    { who: 'gunner', fire: { slot: 22, shots: 3, gap: 3, seed: 3 } },
    { who: 'sentry', fire: { slot: 27, shots: 2, gap: 3, seed: 4 } },
    // Ours on watch behind the sandbags (2026-12-24, new in the user's picture): a breath, the rifle
    // lifted or lowered, long uneven holds, no shot.
    {
      who: 'west',
      play: { poses: [0, 1, 0, 1, 2, 1, 0, 3, 0], frames: [16, 19, 23, 6, 17, 13, 27, 22, 9] },
    },
    {
      who: 'mid',
      play: { poses: [0, 3, 0, 1, 0, 1, 2, 1, 0], frames: [27, 15, 18, 24, 14, 5, 21, 11, 8] },
    },
    {
      who: 'east',
      play: { poses: [0, 1, 0, 3, 0, 1, 2, 1, 0], frames: [8, 26, 17, 25, 31, 9, 14, 7, 21] },
    },
    // Ours, running up the slope: the one behind does not fire, the leader fires most.
    { who: 'rear', run: { rate: 4.7, from: 1.4 } },
    { who: 'lead', run: { rate: 5.2, from: 0 }, fire: { slot: 19, shots: 3, gap: 3, seed: 5 } },
    { who: 'point', run: { rate: 5.6, from: 2.7 }, fire: { slot: 26, shots: 3, gap: 2, seed: 6 } },
  ],
  'briefing-defence': [
    // Their wave running at us, on the user's picture (2026-12-24). Three only run: two far
    // back, and the first, whose flash would light the head of our man in front of him. The last is
    // drawn first: he runs behind the fourth.
    { who: 'last', run: { rate: 5.3, from: 2.2 } },
    { who: 'first', run: { rate: 5.1, from: 0 } },
    {
      who: 'second',
      run: { rate: 5.5, from: 1.3 },
      fire: { slot: 37, shots: 2, gap: 3, seed: 12 },
    },
    { who: 'third', run: { rate: 5.8, from: 2.6 }, fire: { slot: 41, shots: 3, gap: 2, seed: 13 } },
    {
      who: 'fourth',
      run: { rate: 4.8, from: 0.7 },
      fire: { slot: 23, shots: 3, gap: 3, seed: 14 },
    },
    { who: 'fifth', run: { rate: 5.4, from: 3.2 }, fire: { slot: 47, shots: 2, gap: 4, seed: 15 } },
    { who: 'sixth', run: { rate: 5.7, from: 1.9 } },
    // The two flags, theirs small and quick, ours big and slower.
    { who: 'colours', run: { rate: 6, from: 1.1 } },
    { who: 'banner', run: { rate: 4.8, from: 0 } },
    // Our line behind the sandbags, in short bursts.
    { who: 'left', fire: { slot: 27, shots: 3, gap: 3, seed: 16 } },
    { who: 'middle', fire: { slot: 21, shots: 2, gap: 3, seed: 17 } },
    { who: 'right', fire: { slot: 25, shots: 3, gap: 2, seed: 18 } },
  ],
  // The crowd (the user, 2026-12-21), on the user's own picture since 2026-12-24. The torch under the
  // burning banner leads, with the red baton beside it and the armoured man's fist; the others lift an arm
  // now and then, so the crowd is angry and not a blur.
  'briefing-uprising': [
    // Ours sways from its fixing, four seconds there and back; the rebels' rag flaps.
    { who: 'banner', run: { rate: 1.5, from: 0 } },
    { who: 'rag', run: { rate: 5, from: 0 } },
    // A few heads that bob a pixel, group by group.
    { who: 'west', run: { rate: 1.3, from: 0 } },
    { who: 'middle', run: { rate: 1.1, from: 0.6 } },
    { who: 'east', run: { rate: 1.5, from: 0.3 } },
    // The front row's: they breathe or look round, with long rests.
    { who: 'cap', play: { poses: [0, 1, 0, 2, 0], frames: [33, 14, 41, 19, 24] } },
    { who: 'hood', play: { poses: [0, 2, 0, 1, 0], frames: [21, 26, 38, 11, 47] } },
    { who: 'goggles', play: { poses: [0, 1, 0, 1, 0], frames: [46, 12, 29, 17, 23] } },
    { who: 'mask', play: { poses: [0, 2, 0, 1, 0], frames: [58, 22, 35, 13, 31] } },
    // The arms. Pose 0 is the picture's. A fist is highest in it and drops to 2 before it goes up
    // again; a torch tips one way in 1 and the other, lower, in 2.
    { who: 'back', play: { poses: [0, 1, 0, 2, 0], frames: [31, 5, 2, 7, 37] } },
    { who: 'deep', play: { poses: [0, 2, 0, 1, 0, 2, 0], frames: [44, 6, 3, 4, 29, 5, 11] } },
    { who: 'near', play: { poses: [0, 1, 0, 2, 0, 1, 0], frames: [14, 4, 3, 8, 37, 5, 18] } },
    { who: 'tall', play: { poses: [0, 1, 2, 1, 0], frames: [38, 3, 4, 2, 20] } },
    { who: 'under', play: { poses: [0, 1, 0, 2, 0], frames: [43, 6, 4, 5, 33] } },
    { who: 'edge', play: { poses: [0, 1, 2, 1, 0, 1, 0], frames: [27, 2, 5, 2, 32, 4, 9] } },
    { who: 'right', play: { poses: [0, 2, 0, 1, 0], frames: [12, 9, 32, 6, 14] } },
    // In 3 and 4 the torch is still and its flame licks, for no flicker reaches it over the banner.
    {
      who: 'sway',
      play: {
        poses: [0, 1, 0, 3, 0, 2, 0, 4, 0, 1, 0, 3, 0, 2, 0, 4, 0],
        frames: [5, 6, 2, 3, 4, 7, 2, 3, 5, 8, 3, 2, 4, 5, 3, 4, 6],
      },
    },
    {
      who: 'brand',
      play: { poses: [0, 2, 0, 1, 0, 2, 0, 1, 0], frames: [13, 6, 3, 9, 2, 5, 3, 7, 21] },
    },
    {
      who: 'pump',
      play: {
        poses: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0],
        frames: [6, 2, 4, 1, 5, 2, 3, 1, 4, 2, 5, 1, 22],
      },
    },
  ],
  // The xenos run (the user, 2026-12-21: "les xeno courent"), quick and none in step, the near
  // one a heavier stride; our flag waves and the two on the wall fire down into them. On the user's
  // own picture (2026-12-24) all fifteen run, in the order they are laid, the farthest first.
  'briefing-raid': [
    { who: 'banner', run: { rate: 5.2, from: 0 } },
    { who: 'last', run: { rate: 6.7, from: 1.9 } },
    { who: 'far', run: { rate: 6.0, from: 0.2 } },
    { who: 'third', run: { rate: 6.1, from: 3.3 } },
    { who: 'first', run: { rate: 6.5, from: 2.4 } },
    { who: 'rift', run: { rate: 5.5, from: 1.5 } },
    { who: 'climber', run: { rate: 6.3, from: 0.4 } },
    { who: 'front', run: { rate: 5.7, from: 3.6 } },
    { who: 'sixth', run: { rate: 6.4, from: 0.9 } },
    { who: 'second', run: { rate: 5.8, from: 2.1 } },
    { who: 'fifth', run: { rate: 6.2, from: 2.7 } },
    { who: 'west', run: { rate: 6.6, from: 3.0 } },
    { who: 'fourth', run: { rate: 5.9, from: 1.2 } },
    { who: 'low', run: { rate: 5.6, from: 1.7 } },
    { who: 'crawler', run: { rate: 5.4, from: 2.6 } },
    { who: 'near', run: { rate: 5.3, from: 0 } },
    { who: 'left', fire: { slot: 23, shots: 3, gap: 3, seed: 21 } },
    { who: 'right', fire: { slot: 29, shots: 3, gap: 2, seed: 22 } },
  ],
  // A calm watch (the user, 2026-12-21): rifles that turn slowly from their pose 0 to 2 and back, a
  // breath (the scouts' 3), long holds. Each pair shares one round, so its two never move together.
  'briefing-frontier': [
    { who: 'pennant', run: { rate: 5.3, from: 0 } },
    { who: 'west', play: { poses: [0, 1, 0, 2, 0, 1, 0], frames: [30, 28, 23, 15, 24, 18, 12] } },
    { who: 'east', play: { poses: [0, 2, 0, 1, 0, 2, 0], frames: [14, 30, 26, 38, 19, 18, 5] } },
    { who: 'banner', run: { rate: 4.6, from: 0 } },
    {
      who: 'scout',
      play: {
        poses: [0, 1, 2, 1, 0, 3, 0, 1, 0, 3, 0],
        frames: [21, 5, 31, 4, 13, 11, 17, 26, 9, 13, 18],
      },
    },
    {
      who: 'second',
      play: {
        poses: [0, 3, 0, 1, 2, 1, 2, 1, 0, 3, 0],
        frames: [10, 20, 8, 8, 20, 14, 14, 18, 31, 13, 12],
      },
    },
  ],
  // On the user's picture (2026-12-24): the banner waves as the marines raise it; the Dictator breathes
  // heavily, and the marine who aims at him slowly, never with him.
  'victory-terran': [
    { who: 'banner', run: { rate: 4.4, from: 0 } },
    { who: 'king', play: { poses: [0, 1, 0, 1, 0, 1], frames: [17, 12, 21, 14, 15, 10] } },
    { who: 'aim', play: { poses: [0, 1, 0, 1], frames: [27, 19, 32, 23] } },
  ],
  // On the user's picture (2026-12-24): the master breathes, his blade held high; the Dictator on his
  // knees breathes too, slower and never with him.
  'victory-hyoko': [
    { who: 'master', play: { poses: [0, 1, 0, 1, 0, 1], frames: [19, 14, 23, 12, 20, 16] } },
    { who: 'king', play: { poses: [0, 1, 0, 1], frames: [33, 21, 40, 25] } },
  ],
  'victory-krigare': [
    // The chief pumps his claws (the user, 2026-12-21): pose 0 is the top, 3 the lowest. Six
    // lifts in the round, two of them only a quick half pump after the one before (a double pump),
    // each with its own pace and its own hold at the top.
    {
      who: 'chief',
      play: {
        poses: [
          0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 1, 0, 1, 2, 3,
          2, 1, 0,
        ],
        frames: [
          14, 3, 3, 9, 4, 3, 22, 2, 3, 5, 3, 2, 4, 2, 4, 3, 17, 3, 4, 12, 4, 4, 26, 2, 5, 2, 3, 2,
          2, 6, 3, 3, 6,
        ],
      },
    },
    // The two guards only breathe, about three seconds a breath, each at his own pace.
    { who: 'left', run: { rate: 0.7, from: 0.1 } },
    { who: 'right', run: { rate: 0.61, from: 0.5 } },
    { who: 'king', play: { poses: [0, 1, 0, 1], frames: [31, 22, 37, 26] } },
  ],
};
/** A runner's pace drifts either way by this many poses, over this many seconds: never quite even. */
export const DRIFT = { poses: 0.35, period: 7.3 } as const;

/**
 * The rows of a picture (of its 360, from the top) a screen too low for all of it still shows: the
 * picture is drawn narrower rather than cut higher. The assault's two nearest soldiers have their
 * feet at row 302, cut at 1280 x 720 (the user, 2026-12-21); the rest leaves room for the zoom.
 */
export const KEEP: Readonly<Record<string, number>> = {
  'briefing-assault': 330,
  // The fighter kneels behind the rock at row 336 (2026-12-28).
  'briefing-infiltration': 336,
};

/**
 * Pictures zoomed from their top left corner, with no pan: the raid's near xeno has its tail at
 * the left edge and our flag flies at the top, both cut by the usual pan (2026-12-21).
 */
export const CORNER: ReadonlySet<string> = new Set(['briefing-raid']);

/** How much of a flicker's swing an ember fire's red takes as it dims, and its green as it brightens. */
export const EMBER = { red: 0.3, green: 0.35 } as const;
/** How strong each kind moves: a brightness swing of this share either way. */
export const SWING = { glow: 0.12, pulse: 0.14, flicker: 0.2, scan: 0.35 } as const;
/** How far a pale pulse goes towards white at its height. */
export const PALE = 0.24;
/** Seconds a glow's wave takes to come round, and the pulse's. */
export const PERIOD = { glow: 2.6, pulse: 3.4 } as const;
/** The crowd: columns of this many pixels bob alone, one in this many up at a time, this often a second. */
export const CROWD = { block: 4, row: 11, odds: 7, rate: 1.6 } as const;
/**
 * Falling ash: a fleck every so many columns, its slowest speed and how much faster others fall
 * (pixels a second), its sway to a side in pixels, its grey and how much of it shows.
 */
export const ASH = { apart: 18, slow: 7, spread: 9, sway: 2, grey: 165, light: 0.7 } as const;
/**
 * Rain: a streak for so many pixels of the picture, its length and speed (pixels, a second; twice
 * both for the near ones), how far left it leans a row, its colour and how much of it shows.
 */
export const RAIN = {
  each: 3600,
  long: 9,
  speed: 330,
  slant: 0.42,
  colour: [178, 194, 210],
  light: 0.17,
} as const;
/** Lightning far off: a flash every so many seconds, up to 100 `late` after, its stroke, its fade and its gain. */
export const FLASH = { every: 6.5, late: 0.03, stroke: 0.09, fade: 0.6, gain: 0.9 } as const;
/** The scan line's speed across the globe (pixels a second) and its half thickness. */
export const SCAN = { speed: 18, half: 2.5 } as const;
/** The motion's frame rate: an old console's few changes a second, cheap to draw. */
export const MOTION_FPS = 12;
