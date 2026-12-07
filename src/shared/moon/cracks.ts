// The numbers of Tranquility's rift (rift.ts turns them into the grid, the floor's brushes, the
// relief's voids and the bots' hops): where the lip stays straight, the hollow, the cracks, the
// jumps across them, the rovers' ramps, the sinkholes and their pylons, all red's, blue's the
// mirror. No DOM, no Node API.

/** Where the lip stays straight, x0 to x1: the west jump's spurs, a mound and its flanks, the bridge, the east stones and the other mound. */
export const STRAIGHT = [
  [12, 24],
  [36, 60],
  [72, 88],
  [124, 156],
];
/** A hollow in red's field, its middle x, z and how deep: the slab is lowered under it (HOLLOW's square, 3 m), the relief is the floor there. */
export const HOLLOW = [114, 176, 2];

/**
 * The cracks, red's: each a line of points x, z from the centre line and half its width there.
 * The width swells and narrows with a noise along it (0.8 to 1.2 times) and its edge is broken by
 * a finer one (half a metre). They join (the user, 2026-11-27: from island to island): the
 * front one runs across the field from wall to wall in front of the base, and the long ones,
 * the side ones and the sinkholes cut what is between it and the rille into islands, each
 * reached by a jump (CROSSINGS). The two long ones still run on almost to the dome's door and
 * the module's airlock. Kept whole: the west jump's run-up and take-off, the bridge's landing,
 * the east stones' approach, and each mound with the rover's run-up behind it.
 */
export const CRACKS = [
  // The long one to the dome's door.
  [
    [66, 6, 2.4],
    [65.5, 14, 2.8],
    [63.5, 22, 4],
    [63, 30, 5],
    [66, 38, 4.6],
    [71, 46, 3.8],
    [75, 54, 3],
    [78, 62, 2.2],
    [79.5, 67, 0.9],
  ],
  // The long one to the airlock.
  [
    [96, 6, 2.4],
    [94, 14, 3.2],
    [89.5, 22, 4.2],
    [88, 30, 4.4],
    [88.5, 38, 4],
    [92, 45, 3.2],
    [96, 49, 2.2],
    [99, 51, 1.1],
  ],
  // From the west sinkhole to the front.
  [
    [34.5, 36, 2.4],
    [37, 45, 3],
    [36.5, 53, 2.4],
    [35, 58, 1.8],
    [34.5, 61, 1.8],
  ],
  // From the lip to the west sinkhole, east of the west jump.
  [
    [28.5, 6, 1.6],
    [29, 14, 1.6],
    [29.5, 21, 1.8],
    [31, 27, 2],
  ],
  // The front: wall to the first long one, on to the second, on to the east wall.
  [
    [-1, 60, 2.2],
    [12, 61, 2.3],
    [26, 60, 2.5],
    [40, 61, 2.4],
    [48, 61.5, 2.4],
    [56, 62, 2.4],
    [64, 61, 2.4],
    [70, 59, 2.4],
    [76.5, 58, 2.4],
    [82, 57, 2.3],
    [88, 55.5, 2.3],
    [94, 51.5, 2.1],
    [98.5, 50.5, 2],
    [106, 50.5, 2],
    [114, 50.8, 2],
    [122, 50.8, 2],
    [128, 52, 2],
    [132, 54.5, 2.2],
    [136, 58, 2.4],
    [148, 62, 2.4],
    [161, 63, 2.2],
  ],
  // Across the west: the wall to the west sinkhole.
  [
    [-1, 36, 2.2],
    [10, 35, 2.5],
    [22, 34, 2.3],
    [29, 31.5, 2],
  ],
  // Across the middle: the first long one to the second.
  [
    [64.5, 35, 2.2],
    [70, 36, 2.3],
    [77, 35.5, 2.2],
    [83, 34.5, 2.2],
    [88, 33, 2],
  ],
  // Across the east: the second long one by the lip's cracks to the east sinkhole.
  [
    [89.5, 22, 2],
    [94, 21, 2.2],
    [100, 20, 2.3],
    [107, 18.5, 2.1],
    [115, 17.5, 2],
    [122, 21.5, 2.1],
    [128, 24.5, 2],
    [132, 27, 2],
  ],
  // From the east sinkhole to the front, west of the east run-up.
  [
    [132, 27, 1.6],
    [134, 33, 1.4],
    [136, 42, 1.4],
    [136, 52, 1.4],
    [136, 58, 1.6],
  ],
  // A short one in the lip.
  [
    [31.5, 6, 1.6],
    [31, 10, 0.9],
  ],
];
/**
 * The jumps between the islands, red's: a point in a crack and the way across it (x, z from the
 * centre line, a unit vector). A body takes off a metre short of the edge and lands 1.5 m past
 * the far one (hops()): the bots' links, flown both ways in moon/crossings.test.ts.
 */
export const CROSSINGS = [
  // Over the front: the north-west, the mound's, the middle, the hollow's and the east island.
  [18, 60.6, 0, 1],
  [44, 61.2, 0, 1],
  [85, 56.3, 0, 1],
  [118, 50.8, 0, 1],
  [141, 59.7, 0, 1],
  // Between the islands.
  [6, 35.5, 0, 1],
  [29, 12, 1, 0],
  [65.7, 10, 1, 0],
  [93, 16, 1, 0],
  [78, 35.3, 0, 1],
  [103, 19.6, 0, 1],
  [136, 45, 1, 0],
];
/**
 * The rovers' ramps, red's (the user, 2026-11-27: discreet, marked by an orange band at the top as
 * the west long jump's spur is): a point in a crack's middle, the way a rover jumps it (a unit
 * vector). The relief rises KICK_H m over 7 m to 2 m short of the point, level 4 m across and 2.5 m
 * of flank each side (moon.ts at()); a rover at speed flies the crack off it. One on each branch
 * of the cracks between two islands where there is room for one, and both ways over the front
 * crack facing the rovers parked before the base.
 */
export const KICKERS = [
  // Over the front: both ways facing the parked rovers, one way elsewhere.
  [62, 61.25, 0, -1],
  [62, 61.25, 0, 1],
  [154, 62.5, 0, -1],
  [154, 62.5, 0, 1],
  [18, 60.6, 0, 1],
  [90, 54.7, 0, -1],
  [117, 50.8, 0, 1],
  // Between the islands.
  [35.8, 55, 1, 0],
  [14, 34.8, 0, -1],
  [65, 17, 1, 0],
  [74, 52.5, 1, 0],
  [78, 35.5, 0, -1],
  [91.7, 44, 1, 0],
];
export const KICK_H = 1.2;
/** The sinkholes, red's: x, z from the centre line, radius (0.85 to 1.15 of it with the bearing). */
export const SINKS = [
  [33, 30.5, 5.5],
  [132, 27, 5.5],
];
/** The pylons to hop on, red's: x, z from the centre line, half side, top. In the sinkholes and the cracks' wide parts. */
export const PYLONS = [
  [31, 30.5, 0.8, 0.3],
  [33.8, 31.8, 0.8, 1.1],
  [36.4, 30, 0.8, 0.4],
  [130, 25, 0.8, 0.8],
  [131, 28.5, 0.8, 0],
  [61, 30, 0.9, 0.6],
  [64, 33.5, 0.8, -0.4],
  [88, 26, 0.8, 0.9],
  [88.5, 34, 0.8, 0.2],
];

/** The grid: cells of S m, NX across x 0 to 160 and NZ from the centre line out. */
export const [S, NX, NZ] = [0.5, 320, 152];
