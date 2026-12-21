// The tuned numbers of Tranquility's generated territories (the user, 2026-12-16: the conquest's
// lesser territories play a simplified, random variant of their region's map, like Diablo's).
// The bases, the dome and the crater round the arena stay as the hand-made map has them; the field
// between the bases and the rille is drawn. Metres, x and z as the map's (red's half z 140 to 280,
// blue's its mirror). No DOM, no Node API.
import type { WorldDef } from '../../world';
import type { Range } from '../random';

/** Draws of a half, at most, before the seed gives up (gen/index.ts then tries the next seed). */
/**
 * The lip's meander (moon/rift.ts lipOf()): how deep its long octave cuts and its wavelength, m.
 * The hand-made rille's 26 and 17; deeper and longer bays, or tight shallow notches, a seed.
 */
export const LIP_DEEP: Range = [18, 40];
export const LIP_WAVE: Range = [9, 30];
/** Its deepest bay, m behind the rille's 8 (the hand-made 6.5): a wider rille where it bites deep. */
export const LIP_CAP: Range = [4.5, 10];
export const ATTEMPTS = 6;

/**
 * The rille's crossings, each at an x drawn along the rille, their order shuffled: the bridge (a
 * deck 12 m wide), the long jump (a spur of the lip into the rille, 13.5 m left open: a sprint and
 * a dash) and the stepping stones (three stones, the hand-made map's east ones). `span` is what
 * each keeps straight and level round its middle (west, east of it), `lane` where its bots' run
 * starts on red's side (x from its middle, z).
 */
export const CROSSINGS = {
  bridge: { span: [8, 8], lane: [0, 156] },
  jump: { span: [10, 10], lane: [0, 169] },
  stones: { span: [4, 13], lane: [2.5, 150] },
} as const satisfies Record<string, { span: Range; lane: Range }>;
/** The rille's ends close over their last 8 m (moon/rift.ts lipOf()): crossings keep this far in. */
export const ENDS: Range = [12, 148];
/** The least gap between two crossings' spans, and the share of the room left that a gap takes. */
export const CROSSING_GAP = 6;
/** A second long jump where the rille has room for one: its chance. */
export const SECOND_JUMP = 0.5;

/**
 * The spires in the rille with the power-ups (the double damage, the super armour), as the
 * hand-made map's: 1.8 m square, their tops, on the centre line, at least this far from a
 * crossing's span; the lip straight 3 m each side of them (7 to 8 m of void: a sprint, a double
 * jump and a pull up).
 */
export const SPIRE_TOPS = [2.6, 2.3];
export const SPIRE_ROOM = 5;

/**
 * Where the field's features go: x and z (red's) of the field between the rille's lips and the
 * base, and the rectangles they keep off (the base's buildings, the pads, the rovers). The dome's
 * door is at z 214.7.
 */
export const FIELD = { x: [8, 152], z: [154, 204] } as const satisfies Record<string, Range>;
/** x0, z0, x1, z1 a feature keeps off, with its margin: the modules and tubes, the pads, the dome. */
export const BASE_KEEP = [
  [88, 190, 132, 280],
  [0, 202, 56, 280],
  [54, 208, 106, 280],
];

/**
 * The bots' lanes (routes.ts): out of the dome's door (DOOR) straight down to the trunk's end
 * (TRUNK), clear of the module's corner at x 96, z 196, then to a turn drawn for each crossing
 * (its x a share `bend` of the way to the crossing, its z in `turn`), then to the crossing's lane.
 * Nothing stands within LANE_CLEAR of a lane.
 */
export const DOOR = [80, 211];
export const TRUNK = [80, 192];
export const BEND: Range = [0.35, 0.75];
export const TURN: Range = [172, 184];
/** Round a crater: the bend and the turn's z drawn wider, past the base's side or the crossing's (BEND over 1). */
export const BEND_WIDE: Range = [-0.3, 1.4];
export const TURN_WIDE: Range = [162, 190];
/** And swerved sideways by up to this, m: a lane straight ahead of the door has no bend to widen. */
export const SWERVE = 24;
export const LANE_CLEAR = 3;

/**
 * The craters in the field: radius, the bowl's depth under the floor and the rim's height over it
 * (both in metres). Its slab is lowered in a square round it (moon/rift.ts hollows): the bowl dips
 * under the floor. Between one and three, apart by GAP.
 */
export const CRATERS: Range = [2, 4];
/** The level ground a crater keeps off past its rim's reach (its outer slope is gentle already), m. */
export const BOWL_LEVEL = 1;
export const CRATER_R: Range = [8, 12];
export const CRATER_DEEP: Range = [2, 3.2];
export const CRATER_RIM: Range = [1, 1.8];
/** The rim falls to the field at this many radii. */
export const CRATER_OUT = 1.45;
/** Between two features, past their reaches. */
export const GAP = 3;

/** The mounds: smooth humps, radius and height, one to three. */
export const MOUNDS: Range = [1, 3];
export const MOUND_R: Range = [7, 12];
export const MOUND_H: Range = [1.8, 3.2];

/**
 * The boulders, cover by the lanes: radius and height as the hand-made map's (none under 1.8 m: a
 * low one would be walked over), three to six, each within ROCK_NEAR of a lane past its clearance.
 */
export const ROCKS: Range = [4, 8];
export const ROCK_R: Range = [1.8, 3.4];
export const ROCK_H: Range = [1.9, 3.7];
/** How far a boulder keeps from the dome's door, m: no cover by the spawns and the flag. */
export const ROCK_HOME = 16;
export const ROCK_NEAR = 9;

/**
 * The cracks: from the rille's lip into the field, winding, a dead end (the field stays one
 * piece): their count, length, half width and the step between their points.
 */
export const CRACKS: Range = [4, 6];
/** How near a lane a crack's edge comes, m (a crater's keeps LANE_CLEAR): a hazard to the careless. */
export const CRACK_CLEAR = 1.5;
/**
 * The least a field is drawn with (the user, 2026-12-16: no seed an empty field), red's half: its
 * relief's score, 4 m for each metre of its craters' radii and a metre for each of its cracks
 * (two craters of 8 m and 36 m of cracks; one of 12 and 52 m). The field drawn again until it
 * scores that, the fullest kept; craters, then cracks, topped up round its lanes to their own
 * shares (field.ts).
 */
export const RELIEF_FLOOR = 100;
/** A field's craters' radii, then its cracks' metres, topped up to these after its lanes. */
export const RADII_FLOOR = 16;
export const CRACK_FLOOR = 50;
/** The fields drawn at most for one rille (30 since the rock shelves, 2026-12-18: 20 left a crowded seed no crack). */
export const FIELDS = 30;
export const CRACK_LONG: Range = [30, 60];
export const CRACK_WIDE: Range = [2.2, 4.2];
/** The chance a crack forks, its branch's bearing off the crack's (radians) and its length, m. */
export const FORK = 0.75;
export const FORK_TURN: Range = [0.6, 1.2];
export const FORK_LONG: Range = [12, 24];
export const CRACK_STEP = 6;
/** A sinkhole in the field: its chance, its radius. */
export const SINK = 0.6;
export const SINK_R: Range = [3.5, 5];

/** The small relief over the field (moon/ground.ts's hummocks): its height, 0.3 m to a hummock. */
export const HUMMOCKS = 0.35;
/**
 * The field's swells (moon/ground.ts's): two noises 15 and 31 m to a wave, up to SWELL m, off the
 * lips, the level ground and the crossings' strips, on a stretch of the noise drawn a map.
 */
export const SWELL = 2.4;

/** The packs drawn in the field, red's (blue's their mirrors): health and ammo, on lanes' turns. */
export const FIELD_PACKS = 2;
/** How far a field pack keeps from the others, and from the base's, m (test/pickups asks 4 PACK_R). */
export const PACK_GAP = 6;
/**
 * The base's pickups, red's, as the hand-made map has them: health in the dome and on the module
 * roof, ammo by the pads and on the second module, cells on the tube and by the pads, armour on
 * the module roof.
 */
export const BASE_PICKUPS: Record<
  'packs' | 'ammo' | 'cells' | 'vests',
  [number, number, number][]
> = {
  packs: [
    [118, 5, 226],
    [80, 3.5, 253.5],
  ],
  ammo: [
    [50, 0, 246],
    [103, 5, 200],
  ],
  cells: [
    [106.5, 3.5, 226],
    [35, 0, 244],
  ],
  vests: [[107, 5, 200]],
};

/**
 * A generated moon's light and regolith (the user, 2026-12-16: the palette varies too): the sun,
 * the sky, a dust haze, and the tint over the regolith and its rocks (WorldDef.tints, the
 * scenery's). The team colours never change.
 */
export interface Palette {
  name: string;
  regolith: [number, number, number];
  sun: WorldDef['sun'];
  sky: WorldDef['sky'];
  fog?: WorldDef['fog'];
}

export const PALETTES: Palette[] = [
  {
    // The hand-made map's: low from the east, white and hard, a near black sky.
    name: 'grey',
    regolith: [1, 1, 1],
    sun: { dir: [0.87996, 0.40998, 0.23999], color: [3, 2.95, 2.85] },
    sky: [
      [0.002, 0.002, 0.006],
      [0.02, 0.02, 0.035],
    ],
  },
  {
    // A sun just over the hills: long shadows, warm light, a tan regolith.
    name: 'dawn',
    regolith: [1.08, 0.97, 0.84],
    sun: { dir: [0.9, 0.22, -0.37], color: [3.2, 2.45, 1.75] },
    sky: [
      [0.003, 0.002, 0.006],
      [0.06, 0.035, 0.03],
    ],
  },
  {
    // High maria basalt: a dark blue-grey floor under a high white sun, dimmer than the grey's (high,
    // it lights the floor twice as much; at the grey's strength the floor read as light as the grey's).
    name: 'basalt',
    regolith: [0.52, 0.54, 0.6],
    sun: { dir: [-0.45, 0.8, 0.4], color: [2.5, 2.48, 2.45] },
    sky: [
      [0.002, 0.003, 0.008],
      [0.02, 0.025, 0.045],
    ],
  },
  {
    // Iron-rich highlands: an ochre floor, a sun from the west.
    name: 'ochre',
    regolith: [1.12, 0.9, 0.72],
    sun: { dir: [-0.82, 0.45, -0.35], color: [3, 2.75, 2.4] },
    sky: [
      [0.004, 0.002, 0.004],
      [0.05, 0.03, 0.025],
    ],
  },
  {
    // Earthlight and a pale blue sun: a cool, dim floor.
    name: 'earthlight',
    regolith: [0.86, 0.94, 1.08],
    sun: { dir: [0.3, 0.6, -0.74], color: [1.9, 2.2, 2.9] },
    sky: [
      [0.002, 0.004, 0.012],
      [0.02, 0.04, 0.08],
    ],
  },
  {
    // Dust kicked up by a mine's blasts: a brown haze over a warm floor.
    name: 'dust',
    regolith: [1.04, 0.96, 0.86],
    sun: { dir: [0.6, 0.62, 0.5], color: [2.8, 2.55, 2.2] },
    sky: [
      [0.01, 0.008, 0.008],
      [0.09, 0.07, 0.055],
    ],
    fog: [0.09, 0.075, 0.06, 0.0035],
  },
];

/**
 * The rock shelves (the user, 2026-12-18: more platforms at different heights, the parkour kept):
 * outcrops of two or three mesas off the lanes, each a tier over the last, climbed from a run-up on
 * the ground (gen/moon/shelves.ts). Under half gravity a jump rises 2.45 m and a hand catches a top
 * 1.2 to 2.4 m over the feet: a shelf of 2 m is jumped onto, each tier 2 m over the last is jumped
 * onto from the one below, and the ledge of 4 m is a jump and a pull up from the ground. Their
 * number a half, the chance of a third tier, the first tier's top over the level ground round it
 * and how far each next one rises over the last (tops of 1.5 to 2, 3.3 to 4.1, 5.1 to 6.2 m).
 */
export const OUTCROPS: Range = [2, 4];
/** The least a half is drawn with: shelves topped up round the lanes to this many. */
export const OUTCROP_FLOOR = 2;
export const THIRD_TIER = 0.75;
export const MESA_LOW: Range = [1.5, 2];
export const MESA_RISE: Range = [1.8, 2.1];
/** A mesa's sides, m: across the climb, and along it (the top a body lands on and runs off). */
export const MESA_WIDE: Range = [5, 7];
export const MESA_DEEP: Range = [4, 5.5];
/**
 * How the next tier joins the one below: its foot rises from the lower top, MESA_STEP m in from
 * that top's far edge (a stepped outcrop), or, at the chance MESA_GAP_CHANCE, stands MESA_GAP m
 * past it (a jump across and up). Its middle swings across the climb by up to MESA_SWING m.
 */
export const MESA_STEP: Range = [1, 1.5];
export const MESA_GAP: Range = [1.5, 2.5];
export const MESA_GAP_CHANCE = 0.4;
export const MESA_SWING = 0.5;
/** The run-up on the ground before the first tier, and where the jump goes off, m from its foot. */
export const MESA_RUN = 6;
export const MESA_TAKEOFF = 2.5;
/** Where a leap from a top goes off, m before the next tier's foot (stepped) or the top's edge (a gap). */
export const MESA_OFF = [1.6, 0.6];
/** How far past a lane's clearance an outcrop keeps: a bot on its run never meets one. */
export const MESA_LANE = 0.5;

/**
 * The jump ramps by the cracks (the user, 2026-12-21: the generated maps lacked the light ramps the
 * hand-made one has by its ravines): the same ramps and orange band (moon/cracks.ts KICKERS,
 * KICK_H), placed by gen/moon/kickers.ts. How many a half aims for; a field whose cracks have no
 * more room gets fewer (one seed in twenty under two).
 */
export const RAMPS: Range = [4, 6];
/** Added to the seed for the ramps' own draws: the rest of a seed's map stays as it was. */
export const RAMP_SEED = 0x6b1c;
/** The ramps are drawn this many times at most, the most kept: one in a corner may shut two out. */
export const RAMP_DRAWS = 8;
/**
 * The void a ramp flies, m: a runner's sprint and jump off its top carry 13 m, a rover 9 m or more from
 * a run-up of 12, a sprint alone 4.
 */
export const RAMP_VOID: Range = [2, 7.5];
/** Where the crack's edge is along a ramp, m from its point (its top at -2 to -1.5, down to the floor at 1.5). */
export const RAMP_EDGE: Range = [-3.75, -0.25];
/** The unbroken ground before the edge (the slope in it) and past the far one, m. */
export const RAMP_RUN = 10;
export const RAMP_LAND = 5;
/** Where a sprint and a jump off a ramp come down, m from the edge: no other crack there. */
export const RAMP_JUMP: Range = [10, 14.5];
/** Between two ramps' points, m; two facing each other over one crack may share it, as the hand-made ones do. */
export const RAMP_APART = 12;
/** The swells and the hummocks are back this far past a ramp, its run-up and its landing, m. */
export const RAMP_FADE = 9;
/** How far a ramp's slope and flanks keep from a lane, m: the ground a bot runs on is not raised. */
export const RAMP_LANE = 1.5;
