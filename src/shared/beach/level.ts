// Landfall's assembly (docs/BEACH.md): red's half, flipped for blue's, the centre line, what the
// scenery draws, the spawns and the WorldDef. Each generator returns its parts (a brush and the
// kind the scenery draws on it); this file lists the brushes and the pieces in their fixed orders.
import type { Brush, Spawn, WorldDef } from '../world';
import { FOOT, bunker } from './bunker';
import { FOREST_SOLID } from './forest';
import { shut } from '../mapcheck/geometry';
import { box, both, flip, flipPoint, ghost, on, pieceOf, type Part, type Piece } from './boxes';
import {
  BOGIE,
  BLADES,
  CAMP_PIECES,
  CONTAINER,
  DAIS,
  ENGINE,
  FALLEN,
  FIRES,
  FLAME,
  FLAKS,
  FLOATS,
  GEAR,
  GUNS,
  LAST,
  PANEL,
  RAILS,
  RIFLES,
  ROCKETS,
  SCRAP,
  shelter,
} from './camp';
import { MID, STONE, WOOD, ZED, type Vec3 } from './constants';
import { CAMP, DECKS, DEPTH, EDGE, FRAME, HOLD, HULL } from './frame';
import { at, CELL, NODE, walked } from './ground';
import { ISLES, SPIRE_PARTS, SPIRES, isletOf } from './islets';
import { CRAGS, TRUNKS } from './rocks';
import { wing } from './wing';
import { BACK, centre, GAPS, LINE } from './wreck';

/** The bunker in the forest: its brushes and the station its console is. */
export const [BUNKER_BRUSHES, BUNKER_DEF] = bunker();

/** Red's wing, and the tarpaulins over the camp's racks. */
const WING = wing();
const SHELTERS = [...shelter(49, 221), ...shelter(71, 221)];
const brushOf = (p: Part) => p.brush;

/** Red's headland rocks' boxes. */
const HEADLAND = CRAGS.flatMap(c => c.parts).map(([x0, y0, z0, x1, y1, z1]) =>
  ghost(box(x0, y0, z0, x1, y1, z1, STONE)),
);
/**
 * The seams between two rocks of the headland, or a rock and the forest's wall, filled: slots
 * 0.12 to 0.72 m wide at body height that a runner snagged in (map report cracks.ghost, the user,
 * 2026-12-17: closed). Both halves, written once.
 */
const SEAMS = shut([...HEADLAND, ...HEADLAND.map(flip), ...FOREST_SOLID]);

const half: Brush[] = [
  ...[...WING, ...FALLEN, ENGINE, ...FLOATS, DAIS, ...SHELTERS].map(brushOf),
  ...[PANEL, CONTAINER, GEAR, BOGIE, LAST, ...Object.values(SCRAP).flat()].map(brushOf),
  // The first palms' trunks.
  ...TRUNKS.map(([x, z, r]) => {
    const y = walked(x, z);
    return ghost(box(x - r, y - 1, z - r, x + r, y + 9, z + r, WOOD));
  }),
  // The islets behind the tail.
  ...ISLES.map(([x0, y0, z0, x1, y1, z1]) => ghost(box(x0, y0, z0, x1, y1, z1, STONE))),
  // The headland, and the wall in it.
  ...HEADLAND,
  {
    ...ghost(box(-60, -10, ZED - EDGE.cape, EDGE.east + 2, 40, ZED - EDGE.cape + 2, STONE)),
    slick: true,
    sheer: true,
  },
];

/** Red's pieces: the camp's (the order it lists them in), the wing's, then the tarpaulins'. */
const MINE: Piece[] = [...CAMP_PIECES, ...WING.map(pieceOf), ...SHELTERS.map(pieceOf)];

/**
 * What the scenery draws on the map's boxes, both halves, blue's mirrored: the hull's sections
 * (x0, x1, the axis' height), every piece of the wreck and of the camps by kind (skin, deck,
 * fairing, wingpiece, rail, fallen, heap, frame, raft, engine, float, dais, crate, shelter,
 * panel, container, gear; the hearth, log, wood, mat and drying drawn only), and the headlands' rocks where they stand.
 */
export const LAYOUT = {
  hull: HULL.sections.map(([x0, x1], n) => [x0, x1, HULL.axis[n]]),
  pieces: [
    ...LINE,
    ...MINE,
    ...MINE.map(({ kind, min, max }): Piece => ({
      kind,
      min: [min[0], min[1], ZED - max[2]],
      max: [max[0], max[1], ZED - min[2]],
    })),
  ],
  crags: [
    ...CRAGS,
    ...CRAGS.map(c => ({
      ...c,
      at: [c.at[0], c.at[1], ZED - c.at[2]],
      parts: c.parts.map(([x0, y0, z0, x1, y1, z1]) => [x0, y0, ZED - z1, x1, y1, ZED - z0]),
    })),
  ],
};

// ---------------------------------------------------------------------------------------------
// Spawns, racks, packs.

/** Eight, behind the hearth, facing the other camp. */
const SPAWNS: Spawn[] = [46, 54, 62, 70].flatMap((x): Spawn[] => [
  [x, CAMP, 226, 0],
  [x + 4, CAMP, 229, 0],
]);

const team = (red: boolean) => {
  const side = (p: Vec3) => (red ? p : flipPoint(p));
  return {
    base: side(on(DAIS.brush)),
    spawns: red ? SPAWNS : SPAWNS.map(([x, y, z]): Spawn => [x, y, ZED - z, Math.PI]),
    rack: side(GUNS),
    blade: side(BLADES),
    rifle: side(RIFLES),
    rail: side(RAILS),
    flak: side(FLAKS),
    rocket: side(ROCKETS),
  };
};
/** Where red's buggy is parked, x and z: by the camp's east crate, inside the level sand (FLATS). */
const BUGGY = [79, 222];
/**
 * The buggies' road through the wreck (the user, 2026-11-30): from red's buggy round its camp's
 * crates to the tip of red's wing, up its middle, then right toward the root's leading edge and in
 * by the gallery's tear (x 64..71, level with the root), across the gallery on ROAD_X, and the same
 * mirrored out by blue's tear and down blue's wing to blue's camp. Blue's road is this one backward.
 * A bot steers for a point 15 m ahead at least (RIDE.LOOK in valet.ts): the line it cuts from the
 * wing's middle to the tear keeps the buggy on the wing, which narrows toward its root.
 */
const ROAD_X = 67.5;
const ROAD_HALF: Vec3[] = [
  [68, 0, 200],
  [55.5, 0, 182],
  [55.5, 0, 172],
  [56.5, 0, 160],
  [58, 0, 151],
  [61.5, 0, 145],
  [65.5, 0, 140],
  [ROAD_X, 0, 134],
];
const ROAD: Vec3[] = [...ROAD_HALF, [ROAD_X, 0, MID], ...ROAD_HALF.map(flipPoint).reverse()];
/** In the gallery, inside red's tear. */
const GALLERY: Vec3 = [70.5, HULL.axis[1] + DECKS[1], MID + 3];

/**
 * The tints of the wreck's cabin on its textures (the user, 2026-11-27: textured props): the
 * economy seats' navy cloth, business's brown leather, the carpet, and the suitcases' red, green
 * and tan. A texture's light then sets how dark.
 */
export const CABIN = {
  navy: [0.09, 0.12, 0.25],
  leather: [0.26, 0.21, 0.18],
  carpet: [0.2, 0.22, 0.33],
  red: [0.4, 0.07, 0.06],
  green: [0.08, 0.2, 0.1],
  tan: [0.45, 0.31, 0.16],
} satisfies Record<string, Vec3>;

export const BEACH: WorldDef = {
  // Highline's runners (docs/BEACH.md): armour in the team's colour, no helmet.
  armor: true,
  name: 'Landfall',
  tag: 'Beach · wreck',
  lore: 'A ship came down across a Caribbean beach, its tail in the lagoon and its nose in the trees. The survivors camp at either end of the sand and fight over the wreck between them.',
  brushes: [
    ...half,
    ...half.map(flip),
    ...centre,
    ...BUNKER_BRUSHES,
    ...FOREST_SOLID,
    // The two tall islets on the centre line, written once.
    ...SPIRE_PARTS.map(([x0, y0, z0, x1, y1, z1]) => ghost(box(x0, y0, z0, x1, y1, z1, STONE))),
    ...SEAMS,
  ],
  tints: Object.values(CABIN),
  teams: [team(true), team(false)],
  // Health: the camp, the strand's west, the hold's door, the first float, the trees; one in each gap.
  packs: both(
    [SCRAP.camp[0], SCRAP.west[2], SCRAP.west[4], FLOATS[0], SCRAP.east[3]].map(p => on(p.brush)),
    ...GAPS.map(({ x, top }): Vec3 => [x, top, MID]),
  ),
  // Ammo: three on the line of debris, three west, three east; two in the hold.
  ammo: both(
    [
      PANEL,
      CONTAINER,
      GEAR,
      SCRAP.west[0],
      SCRAP.west[1],
      SCRAP.west[3],
      SCRAP.east[0],
      SCRAP.east[1],
      SCRAP.east[4],
    ].map(p => on(p.brush)),
    [51, HOLD.floor, MID],
    [67, HOLD.floor, MID],
  ),
  // Cells: the camp, the second container, the second float, the trees, the gallery; one in the hold between the doors.
  cells: both(
    [...[SCRAP.camp[1], LAST, FLOATS[1], SCRAP.east[2]].map(p => on(p.brush)), GALLERY],
    [59, HOLD.floor, MID],
  ),
  // Armour: on the engine in the lagoon, and on the hull's back over the wings.
  vests: both([on(ENGINE.brush)], [63, BACK[1], MID]),
  // The power-ups (the user, 2026-11-28), seen from the whole beach on the two tall islets behind
  // the tail: the double damage on the nearer, the super armour on the further.
  furies: [[SPIRES[0][0], isletOf(SPIRES[0]).top, MID]],
  plates: [[SPIRES[1][0], isletOf(SPIRES[1]).top, MID]],
  // A buggy a camp (the user, 2026-11-27), at the east edge of its level sand clear of the crates,
  // its nose toward the other camp: red's, then blue's. The rover's chassis (rover.ts).
  rovers: [
    [BUGGY[0], CAMP, BUGGY[1], 0],
    [BUGGY[0], CAMP, ZED - BUGGY[1], Math.PI],
  ],
  // The bots drive over the wreck by the ramps, not along their ways on foot (the user, 2026-11-30).
  drives: [ROAD, [...ROAD].reverse()],
  floor: DEPTH,
  water: FRAME.water,
  fires: FIRES.map(([x, y, z, , r]): [number, number, number, number, number] => [
    x,
    y,
    z,
    0.6 * r + FLAME[0],
    FLAME[1],
  ]),
  // The sand and the bed, out to an ellipse round the beach that nobody reaches: the walls and
  // the depth close it first. The hole is the bunker's footprint: its brushes are the floor there.
  relief: {
    hole: FOOT,
    // Further inland than the islets' bound (BOUND in beach/islets.ts): the forest's paths and glade are walked.
    // Its west end the same, x -44; longer along z so that the beach's corners stay inside.
    bound: [80.5, MID, 124.5, 200],
    cell: CELL,
    origin: [0, NODE],
    at,
  },
  // The bunker in the forest (the user, 2026-11-29): its console is the station's mission.
  station: BUNKER_DEF,
  // High over the sea, warm; a blue sky paling to the horizon and a light haze.
  sun: { dir: [-0.47, 0.83, 0.3], color: [3.2, 3, 2.6] },
  sky: [
    [0.1, 0.32, 0.75],
    [0.55, 0.75, 0.9],
  ],
  fog: [0.6, 0.78, 0.9, 0.0012],
  scenery: 'beach',
};
