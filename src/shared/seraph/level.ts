// Seraphfall's assembly (docs/SERAPH.md): red's half, flipped for blue's, the centre line, the
// spawns, the pickups and the WorldDef. Each part of the body writes its pieces; this file lists
// their brushes and the pieces the sculptor draws (LAYOUT), each in its fixed order.
import type { Brush, Spawn, WorldDef } from '../world';
import { both, box, brushOf, flip, flipPoint, ghost, on } from './boxes';
import { BASE, BLADES, GUNS, PERCH_BOX, RAILS, RIFLES, ROCKETS, SPAWNS } from './camp';
import { ANCHOR, CHAIN_PIECES, chains, DEEP, DECK_BOX, EMBERS } from './chains';
import { STONE, ZED, type Piece, type Vec3 } from './constants';
import { fills, LINE_FILLS } from './fill';
import { FRAME, LANE, LEVEL, WING } from './frame';
import { raised, WALL_STEPS } from './raise';
import { RUIN_PIECES } from './ruins';
import { CREST_BOX, FURY, halo, RING_BOXES } from './halo';
import { heart, HEART_PIECES, VEST } from './heart';
import { hell, HELL, HELL_PIECES } from './hell';
import { ARM_BOXES, limbs, SPAR_BOXES } from './limb';
import { BLADE, GUARD_BOX, PLATE, sword } from './sword';
import { BACK, RIB_BOXES, SKULL_BOX, STERNUM, torso, TORSO_PIECES } from './torso';
import { BONE_BOX, HALO_STEPS, QUILL_TOP, RIBS_STEPS, SHOULDER, wing, WING_PIECES } from './wing';

/** How high the walls at the map's edges stand: nobody is over them. */
const SKY = 60;

/** One of those walls: no chain holds on it. */
const slick = (b: Brush): Brush => ({ ...ghost(b), slick: true });

const half: Brush[] = [
  brushOf(PERCH_BOX),
  ...wing(),
  ...limbs(),
  // The ribs raised to their drawn blades (raise.ts), which bend away from the middle of their lane.
  ...RIB_BOXES.flatMap((p, i) =>
    raised(p, WALL_STEPS.ribs[i], Math.sign(p.min[0] + p.max[0] - LANE.ribs[0] - LANE.ribs[1])),
  ),
  ...chains(),
  ...hell(),
  ...fills(),
  // The sanctuary's ruins round the camp (ruins.ts): its wall sections and fallen blocks.
  ...RUIN_PIECES.map(brushOf),
  // The wall past the perch: nothing is seen of it, a body thrown that far stops there.
  slick(box(0, LEVEL.hell, WING.edge, FRAME.wide, SKY, ZED, STONE)),
];

const centre: Brush[] = [
  ...torso(),
  ...halo(),
  ...sword(),
  ...heart(),
  ...LINE_FILLS,
  // The walls along the body, past the tail and past the crown.
  slick(box(-2, LEVEL.hell, 0, 0, SKY, ZED, STONE)),
  slick(box(FRAME.wide, LEVEL.hell, 0, FRAME.wide + 2, SKY, ZED, STONE)),
];

/**
 * Every box a runner touches, both halves, blue's mirrored, each with its kind: what the sculptor
 * draws a mesh over, within SKIN of the box's faces, once the brushes are ghosts.
 */
/** The centre line's pieces: the torso's, the halo's, the sword's and the heart's. */
const LINE: Piece[] = [
  ...TORSO_PIECES,
  CREST_BOX,
  ...RING_BOXES,
  GUARD_BOX,
  ...BLADE,
  ...HEART_PIECES,
];
/** Red's: the perch, the wing, the ribs, the chains, the limbs, Hell and the ruins. */
const MINE: Piece[] = [
  PERCH_BOX,
  ...WING_PIECES,
  ...RIB_BOXES,
  ...CHAIN_PIECES,
  ...ARM_BOXES,
  ...SPAR_BOXES,
  ...HELL_PIECES,
  ...RUIN_PIECES,
];

export const LAYOUT: Piece[] = [
  ...LINE,
  ...MINE,
  ...MINE.map((p): Piece => ({
    ...p,
    min: [p.min[0], p.min[1], ZED - p.max[2]],
    max: [p.max[0], p.max[1], ZED - p.min[2]],
    ...(p.down && p.along === 'z' ? { down: p.down > 0 ? -1 : 1 } : {}),
  })),
];

const team = (red: boolean) => {
  const side = (p: Vec3) => (red ? p : flipPoint(p));
  return {
    base: side(BASE),
    spawns: red ? SPAWNS : SPAWNS.map(([x, y, z]): Spawn => [x, y, ZED - z, Math.PI]),
    rack: side(GUNS),
    blade: side(BLADES),
    rail: side(RAILS),
    rifle: side(RIFLES),
    rocket: side(ROCKETS),
    flak: side(HELL.flak),
  };
};

/** A point on a piece's top, `dx` and `dz` from its middle. */
const off = (b: Piece, dx: number, dz = 0): Vec3 => {
  const [x, y, z] = on(b);
  return [x + dx, y, z + dz];
};

export const SERAPH: WorldDef = {
  armor: true,
  name: 'Seraphfall',
  tag: 'A fallen angel in chains',
  lore: 'A seraph the size of a city was struck down in the war of Heaven; seven chains caught it mid-fall, between Heaven above and Hell below. Two orders climb its body for the ember of its heart: the Ascendants would haul it back up, the Penitents would let it drop.',
  brushes: [...half, ...half.map(flip), ...centre],
  teams: [team(true), team(false)],
  // Health: the camp, the Ribs' first feather, the shoulder, the anchor, two islets; the sternum.
  packs: both(
    [off(PERCH_BOX, -15, 5), on(RIBS_STEPS[0]), on(SHOULDER), off(ANCHOR, -6), ...HELL.packs],
    off(STERNUM, -4),
  ),
  // Ammo: the camp, the Halo's first feather, the Quill's ledge, the bone's near end, the deck, the guard, an islet.
  ammo: both([
    off(PERCH_BOX, 15, 5),
    on(HALO_STEPS[0]),
    on(QUILL_TOP),
    off(BONE_BOX, 0, 4),
    on(DECK_BOX),
    off(GUARD_BOX, 0, 12),
    ...HELL.ammo,
  ]),
  // Cells: the anchor, the back over each wing root; the skull, either side of the crest.
  cells: both([off(ANCHOR, 6), off(BACK, 0, 8), off(SKULL_BOX, 0, 3.5)]),
  // Armour: in the heart's basin, and on a large islet each side.
  vests: both(HELL.vests, VEST),
  furies: [FURY],
  plates: [PLATE],
  // A ranked room (conquest) lays no rack: a super armour on each forge islet in the flak
  // shotgun's rack's place (the user, 2026-12-16), a pair, as the large islets carry armour.
  rankPlates: both([HELL.flak]),
  // Hell's crust (hell.ts) catches every fall but into the river of lava, a metre under its surface.
  floor: LEVEL.lava - 1,
  // No `water`: the basin is dry (heart.ts).
  fires: both(EMBERS.map(([x, z]): Vec3 => [x, DEEP, z])).map(
    ([x, y, z]): [number, number, number, number, number] => [x, y, z, EMBERS[0][2], 2.2],
  ),
  // Gold from straight overhead, a little toward the head, dim enough that a white feather keeps
  // its shading; the dusk gold round the Gate over the horizon's amber (the Gate, the bruise away
  // from it and the Maw below are the shader's, seraph-sky/glsl.ts), and a smoke-red haze.
  sun: { dir: [0.24, 0.94, 0.24], color: [1.25, 1.08, 0.74] },
  sky: [
    [0.82, 0.6, 0.32],
    [0.6, 0.29, 0.12],
  ],
  fog: [0.3, 0.07, 0.05, 0.002],
  scenery: 'seraph',
};
