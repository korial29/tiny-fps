// Landfall's frame (docs/BEACH.md): the beach's extent, the wreck's hull and sections, the wing,
// the engines and the camp's hearth.

/**
 * The frame every piece is laid on, metres. Across x, from the sea to the forest: the water is too
 * deep at `sea`, the waterline is at `shore` (the sand is at `water` there), the first trees stand
 * at `trees`, nothing is walked past `east`. Along z the sand runs on past each camp, among rocks,
 * to the headland's mass of rock, which closes the beach before z = `cape` and after ZED - `cape`:
 * past the ends of the 250 m, `cape` being negative.
 */
export const FRAME = { sea: 0, shore: 30, trees: 90, east: 110, cape: -6, water: 0 };

/**
 * Feet under this have gone under: the runner is put back at a spawn (WorldDef.floor, the fall of
 * Highline's roofs, no new rule). The water's surface is y 0 and the eye is 1.6 m over the feet:
 * at 1.4 m of water a standing runner still looks over it.
 */
export const DEPTH = -1.4;
/** Where nobody goes, x and z: the ghost wall behind the first palms, and the one in each headland's mass, 4 m into it (z = cape and ZED - cape). */
export const EDGE = { east: FRAME.trees + 5, cape: FRAME.cape - 4 };
/**
 * The forest walked behind the first palms (the user, 2026-11-29): a glade round the centre line,
 * x0 to x1 and z either side, the bunker's hatch in it (beach/bunker.ts), and red's path to it from
 * the middle of its half, legs of `w` wide, each x0, z0, x1, z1 (blue's is its twin). The first
 * leg opens on the strand under the first palms; the last comes into the glade.
 */
export const FOREST = {
  glade: [138, 172, 18],
  w: 5,
  path: [
    [88, 185, 122, 190],
    [117, 160, 122, 190],
    [117, 160, 150, 165],
    [145, 140, 150, 165],
  ],
};

/**
 * The forest's solid (forest.ts) as tall as the trees (the user, 2026-12-07: it stood 40 m high):
 * each box's top is the highest the drawn sheet gets over it or over its mirror twin (canopy.ts
 * crown(), sampled on the relief's nodes, every `grid` metres (its CELL), over the box and `reach` past its
 * sides, for the sheet's triangles that lean over it), plus `margin`, rounded up to a whole metre. Cut every `step`
 * metres along x and along z (from the centre line), so that the tops follow the sheet.
 */
export const SOLID = { margin: 1, grid: 4, reach: 2, step: [5, 10] };

/**
 * The wreck, a hull along x on the centre line, broken in three: each section's x0 and x1. The
 * tail is in the water, the middle on the sand, the nose in the trees; the two gaps are crossed on
 * foot. `r` is the hull's half width at the belt and `sunk` how deep its axis sits under r, so its
 * back is at 2 r - sunk over the sand. `axis` is the height of each section's axis: each lies level,
 * 2 m in the ground it came to rest on. The back is flat for `spine` either side of the line and
 * the skin is `skin` thick: the hull is hollow.
 */
export const HULL = {
  r: 7,
  sunk: 2,
  sections: [
    [6, 36],
    [44, 74],
    [82, 106],
  ],
  axis: [4, 6.25, 7.5],
  spine: 2.5,
  skin: 0.85,
};
/**
 * The hull's section: its half width at the height h over a section's axis. Round, 7 m at the
 * belt, a keel 7 m under it and a flat back 7 m over it. Only + - * / and Math.sqrt: the host and
 * the clients build the same boxes from it.
 */
export const section = (h: number): number => {
  const q = Math.max(1 - (h * h) / (HULL.r * HULL.r), 0);
  return Math.max(HULL.r * Math.sqrt(Math.sqrt(q * Math.sqrt(q))), h > 0 ? HULL.spine : 0);
};
/**
 * The heights over the axis the skin is cut at, above a section's floor: a box of skin on each
 * flank from one to the next, as wide as the section half way up it. Where a line is one of DECKS
 * the row under it is a floor across the hull instead.
 */
export const LINES = [-4, -2.05, -1.75, 0, 1.95, 2.25, 3.6, 5, 5.5, 6, 6.5, 7];
/** The floors over the axis: the lower deck, the upper one (the middle section's gallery) and the back. */
export const DECKS = [-1.75, 2.25, HULL.r];
/** The section as a table, each line and the half width there. */
export const RINGS = LINES.map(h => [h, section(h)]);
/**
 * The three sections, tail first. `cut`: the lengths it is built in (x0, x1, the share of the
 * section's width there, and a skin so thick that it is solid: the stern). `floor`: the lowest
 * floor over the axis, solid down to the keel (the tail's is awash, the middle's is the hold).
 * `holes`: in the floors, each the index in DECKS, x0, x1 and the half width (9: from skin to
 * skin). `tears`: in both flanks, x0, x1 and the heights over the axis, from one of LINES to
 * another. `fair`: the fairing along each flank from the belt up to the upper deck, x0, x1 and how
 * far out past r; its top is a ledge. `crates`: a crate under the edge of a hole, to climb to the
 * floor above: its x0 and the index of the deck it stands on (-1: the floor). It is 1 m high on
 * the floor, 1.4 m on the lower deck and 2 m on the upper one: the hands reach the edge from it
 * before the head is under the floor above, and the hanging body clears it.
 */
export const SHIP = [
  {
    cut: [
      [6, 7, 0.7, 9],
      [7, 13, 0.76],
      [13, 20, 0.9],
      [20, 36, 1],
    ],
    floor: -4.75,
    holes: [
      [0, 14, 20, 3],
      [1, 24, 29, 9],
      [2, 13, 18.5, 2.3],
    ],
    tears: [
      [21, 30, -1.75, 1.95],
      [31, 36, 2.25, 5],
    ],
    fair: [[30, 36, 3]],
    crates: [
      [18.3, -1],
      [24.2, 0],
      [16.8, 1],
    ],
  },
  {
    cut: [[44, 74, 1]],
    floor: -5,
    holes: [
      [0, 51.5, 56, 3.2],
      [0, 67, 70.5, 9],
      [1, 44, 48, 9],
      [1, 60.5, 65.5, 3],
      [2, 44, 47, 9],
      [2, 53, 58, 2.2],
    ],
    tears: [
      // The hold's doors, their sills a metre over its floor and 2 m over the sand: climbed into.
      [57.5, 60.5, -4, -2.05],
      [47.5, 55, -1.75, 1.95],
      [64, 71, 2.25, 5],
    ],
    fair: [
      [44, 47.5, 3.2],
      [55, 71, 4.4],
      [71, 74, 3],
    ],
    crates: [
      [54.3, -1],
      [60.7, 0],
      [56.3, 1],
    ],
  },
  {
    cut: [
      [82, 90, 1],
      [90, 97, 0.85],
    ],
    floor: -5,
    holes: [
      [0, 86.5, 90, 3],
      [1, 82, 85, 9],
      [2, 87.5, 91.5, 2],
    ],
    tears: [[84.5, 91, -1.75, 1.95]],
    fair: [
      [82, 84.5, 2.7],
      [91, 95, 1.5],
    ],
    crates: [
      [88.3, -1],
      [83.3, 0],
      [87.7, 1],
    ],
  },
];
/** The middle section's hold: its floor and ceiling, the half width inside, its ends, the doors' x0 and x1 and their height. No bulkhead is left in it. */
export const HOLD = {
  floor: HULL.axis[1] + SHIP[1].floor,
  ceil: HULL.axis[1] + LINES[1],
  half: 4.525,
  x: HULL.sections[1],
  door: SHIP[1].tears[0],
  lintel: LINES[1] - SHIP[1].floor,
  walls: [] as number[][],
  way: 2.4,
};

/**
 * Red's wing, lying from the fairing's ledge down to the sand, broken in three. `lead` and `trail`
 * are its outline, x by span from the root (swept, notched, a raked tip); a metre of span is `span`
 * metres on the ground. `root` is x0 and x1 at the hull. `pieces`: the span each runs from and to,
 * how far it was pushed out, its top at its inner and its outer end, and how far its outline is
 * sheared along x for each 1.4 m of it on the ground (it lies turned in the wing's plane). The first is
 * still attached; the breaks are 0.98 m wide, shorter than a buggy's wheelbase (the user, 2026-11-27). `rails`: the x of the two beams that run through the
 * breaks and hold the pieces, 0.45 m wide. Blue's is its twin.
 */
export const WING = {
  root: [45, 71],
  lead: [
    [71, 0],
    [69, 8],
    [64, 18],
    [61.5, 26],
    [60, 26],
    [59, 38],
    [60.5, 38],
    [59, 42],
    [57.5, 46.5],
    [54, 47.5],
  ],
  trail: [
    [45, 0],
    [46.5, 10],
    [50, 30],
    [52.5, 44],
    [54, 47.5],
  ],
  span: 0.78,
  pieces: [
    [0, 14.5, 0, 8.5, 6.4, 0],
    [15.5, 30.5, 0.2, 6.6, 3.2, 0.17],
    [31.5, 47.5, 0.4, 3.0, 1.45, -0.2],
  ],
  rails: [53.5, 58],
};

/**
 * Red's engines, torn off: the middle of each (x, z), its radius and length. The first lies on the
 * sand beside the wreck near the waterline, askew (z by x along it), burning: nobody walks through
 * it. The second lies along z in the lagoon off the tail's end, awash, stood on.
 */
export const ENGINES = [
  [38.5, 150.3, 2.7, 19, 0.78],
  [4.5, 137, 2.5, 9],
];

/**
 * Red's camp: the survivors' hearth its flag stands by (x, z, the radius of what lies round it).
 * An escape pod stood there, a box 6 m wide that read as a building (the user, 2026-11-27).
 */
export const HEARTH = [60, 219, 4];
/** The camp's ground, level. */
export const CAMP = 1.25;
