// Where the story pictures move (the user, 2026-12-16: a few animated pixels, subtle), in the
// pictures' own pixels (480 x 180, scripts/art/conquest), read off the exported pictures. Each
// region names its kind of motion (motion.ts); the pixels it moves are picked by colour inside it.
import type { Region } from './motion';

/** The arena's stands, the same in the three intros and the lost conquest: the crowd shifts. */
const STANDS: Region = {
  kind: 'crowd',
  x: 0,
  y: 8,
  w: 480,
  h: 88,
  // A patch of stands with no one in front: the crowd's colours.
  sample: { x: 0, y: 55, w: 40, h: 40 },
};
/** The Dictator's beams down to the three fighters, the halo of his throne and the rings. */
const BEAMS: Region = { kind: 'glow', x: 0, y: 0, w: 480, h: 180 };

export const MOTION: Readonly<Record<string, readonly Region[]>> = {
  'intro-terran': [STANDS, BEAMS],
  'intro-hyoko': [STANDS, BEAMS],
  'intro-krigare': [STANDS, BEAMS],
  // The two torches on the walls.
  'advisor-krigare': [
    { kind: 'flicker', x: 40, y: 18, w: 20, h: 26 },
    { kind: 'flicker', x: 420, y: 18, w: 20, h: 26 },
  ],
  // The holo-globe on the desk and its beam.
  'advisor-terran': [{ kind: 'scan', x: 163, y: 90, w: 62, h: 80 }],
  // The candle by the scroll.
  'advisor-hyoko': [{ kind: 'flicker', x: 196, y: 100, w: 16, h: 30 }],
  lost: [STANDS],
  // The light through the gates, and the throne room beyond.
  palace: [{ kind: 'pulse', x: 150, y: 0, w: 180, h: 180 }],
};

/** How strong each kind moves: a brightness swing of this share either way. */
export const SWING = { glow: 0.12, pulse: 0.14, flicker: 0.2, scan: 0.35 } as const;
/** Seconds a glow's wave takes to come round, and the pulse's. */
export const PERIOD = { glow: 2.6, pulse: 3.4 } as const;
/** The crowd: columns of this many pixels bob alone, one in this many up at a time, this often a second. */
export const CROWD = { block: 4, row: 11, odds: 7, rate: 1.6 } as const;
/** The scan line's speed across the globe (pixels a second) and its half thickness. */
export const SCAN = { speed: 18, half: 2.5 } as const;
/** The motion's frame rate: an old console's few changes a second, cheap to draw. */
export const MOTION_FPS = 12;
