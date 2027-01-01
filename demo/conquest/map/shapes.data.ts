// The territories' outlines on the world's picture (art.ts), in map pixels, drawn by hand over it
// (2027-01-01) so that each border follows something a player sees: the elevated highway and the
// river split Highline, the jungle's edge and the rocket's road split Landfall, the scorched ground
// holds Seraphfall. Painted in this order, each over the last: an outline may run under a later one,
// whose own edge is then the border between the two, and past the map's
// edges, the coast or the rim, which cut it.
import type { Pt } from './data';

/** The coast, the land's lowest pixel every COAST_STEP pixels from the left: no land past it. */
export const COAST_STEP = 24;
export const COAST: readonly number[] = [
  480, 477, 482, 482, 470, 470, 473, 471, 481, 484, 476, 475, 472, 466, 476, 481, 478, 482, 476,
  466, 472, 474, 475, 484, 477, 462, 453, 435, 430, 446, 459, 468, 476, 468, 467, 476, 475, 480,
  485, 474, 470,
];

/** The space past the planet's rim: a disc, its edge the glow of the air. */
export const SPACE = { x: 1032, y: -103, r: 361 };

const P = (...v: number[]): Pt[] =>
  Array.from({ length: v.length / 2 }, (_, i) => ({ x: v[i * 2], y: v[i * 2 + 1] }));

export const OUTLINES: readonly { id: string; at: readonly Pt[] }[] = [
  {
    id: 'driftwood-cove',
    at: P(700, 300, 790, 240, 800, 222, 838, 190, 1040, 290, 1040, 600, 700, 600, 690, 400),
  },
  {
    // The temple, the waterfall, the salt lake and the spaceport.
    id: 'salt-flats',
    at: P(
      ...[460, 262, 492, 276, 528, 284, 560, 282, 582, 262, 622, 262, 664, 236, 696, 212, 748, 206],
      ...[790, 220, 832, 240, 846, 262, 840, 288, 806, 304, 792, 334, 774, 366, 768, 404, 704, 416],
      ...[690, 440, 560, 440, 460, 420],
    ),
  },
  {
    // The beach of wrecks and the bush behind it.
    id: 'wreck-point',
    at: P(
      ...[440, 404, 486, 404, 508, 396, 532, 410, 568, 424, 606, 400, 646, 386, 672, 396, 704, 412],
      ...[702, 450, 690, 600, 440, 600],
    ),
  },
  {
    // Downtown and the harbour, from the highway to the sea, west of the river.
    id: 'gutter-mile',
    at: P(
      ...[-80, 260, 174, 260, 260, 260, 320, 250, 400, 240, 420, 240, 430, 410, 464, 414, 466, 440],
      ...[464, 600, -80, 600],
    ),
  },
  {
    // The masts' quarter, east of the river.
    id: 'antenna-row',
    at: P(
      ...[392, 245, 420, 240, 474, 248, 492, 280, 506, 318, 490, 346, 490, 384, 502, 396, 466, 414],
      ...[420, 411, 412, 380, 400, 330, 386, 296],
    ),
  },
  {
    // The foundries, between the volcano and the highway.
    id: 'cinder-roof',
    at: P(
      ...[
        -80, 289, -80, 258, 26, 256, 30, 234, 50, 212, 76, 186, 130, 190, 190, 204, 262, 196, 300,
        190,
      ],
      ...[338, 192, 372, 206, 400, 206, 470, 246, 470, 260, 420, 257, 320, 275, 260, 285, 174, 281],
    ),
  },
  {
    id: 'bell-ruins',
    at: P(
      ...[394, 140, 372, 136, 352, 158, 350, 178, 366, 196, 384, 218, 412, 240, 440, 249, 480, 250],
      ...[520, 251, 580, 246, 632, 234, 672, 212, 690, 202, 610, 120, 450, 140],
    ),
  },
  {
    // The gothic naves north of the rift.
    id: 'broken-nave',
    at: P(
      ...[
        394, 140, 382, 114, 402, 82, 428, 78, 464, 66, 470, 40, 510, 20, 536, 28, 574, 46, 596, 38,
      ],
      ...[640, 54, 652, 98, 686, 122, 694, 164, 690, 202, 648, 188, 596, 184, 520, 166, 444, 152],
    ),
  },
  {
    // The cathedral on its island, to the rift's inner rim.
    id: 'ash-chapel',
    at: P(
      ...[607, 166, 596, 186, 591, 205, 572, 215, 554, 220, 536, 216, 523, 222, 508, 221, 492, 219],
      ...[481, 208, 468, 198, 452, 185, 445, 166, 449, 146, 464, 132, 485, 122, 498, 110, 523, 106],
      ...[549, 110, 563, 120, 588, 128, 600, 145],
    ),
  },
  {
    // The Dictator's volcano.
    id: 'palace',
    at: P(
      ...[361, 100, 338, 132, 315, 156, 284, 167, 256, 170, 241, 185, 221, 194, 179, 193, 161, 180],
      ...[136, 180, 103, 177, 62, 166, 36, 137, 44, 100, 44, 64, 72, 38, 93, 15, 129, 11, 158, 14],
      ...[180, 10, 200, 10, 223, 0, 245, 7, 264, 20, 289, 29, 307, 48, 338, 68],
    ),
  },
];

/**
 * Where each territory's crest stands, its name under it: on its own ground, off the landmark it is
 * known by (the cathedral, the temple, the rocket), and clear of the next one's name.
 */
export const ANCHORS: Readonly<Record<string, Pt>> = {
  'cinder-roof': { x: 300, y: 226 },
  'antenna-row': { x: 448, y: 330 },
  'gutter-mile': { x: 130, y: 384 },
  'driftwood-cove': { x: 866, y: 346 },
  'salt-flats': { x: 666, y: 296 },
  'wreck-point': { x: 560, y: 444 },
  'dust-basin': { x: 866, y: 156 },
  'crater-rim': { x: 920, y: 92 },
  'silent-ridge': { x: 826, y: 80 },
  'ash-chapel': { x: 523, y: 190 },
  'broken-nave': { x: 566, y: 70 },
  'bell-ruins': { x: 408, y: 200 },
  palace: { x: 190, y: 168 },
};
