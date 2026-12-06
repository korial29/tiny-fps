// The city round the roofs in numbers: the street grid and its paint (street.ts), the towers, lawns
// and trees of its blocks (skyline.ts), and the cars on its roads (traffic.ts). Metres unless said.

// --- The street (street.ts) ---

/** The ground of the city, metres: about 100 m under the roofs. */
export const STREET = -80;
/** The asphalt's width, and the distance between two roads' centres. */
export const ROAD = 16;
export const PITCH = 72;
/** The paving between the play area and its first road. */
export const PLAZA = 10;
/** How far the near grid reaches past the circle round the play area, metres: its crossings have crosswalks of bars. */
export const REACH = 150;
/**
 * How far from the centre the city goes on, metres, inside the far clip (900 m): the grid carried
 * on, its markings out to MARKS, and a tower to a block (skyline.ts).
 */
export const FAR = 820;
/** The crosswalks at a crossing: a stripe across the road, and its depth. */
export const ZEBRA = 3;
/** The pavement round a building, metres. */
export const WALK = 3;
/** Past this distance from the centre the markings are drawn wider, longer and higher, metres: they keep a pixel, and their depth over the asphalt. */
export const SCALE = 300;
/**
 * How far from the centre the markings and the traffic go, metres: past it the haze leaves a
 * twentieth of them, so they fade into it instead of ending.
 */
export const MARKS = 640;

export const [PAVE, ASPHALT, WHITE, YELLOW] = [
  [0.3, 0.3, 0.29],
  [0.09, 0.09, 0.1],
  [0.8, 0.8, 0.78],
  [0.85, 0.62, 0.08],
];
/** Over the street, at SCALE (the lift goes as the scale's square): the asphalt, the paint, the pavements. */
export const ASPHALT_LIFT = 0.12;
export const PAINT_LIFT = 0.24;
export const WALK_LIFT = 0.3;
/** The edge lines' width and how far in from the asphalt's edge; the centre line's dashes, their start, length and pitch (at SCALE). */
export const EDGE_LINE = 0.4;
export const DASH_FROM = 2;
export const DASH = 4;
export const DASH_PITCH = 9;

// --- The towers, lawns and trees (skyline.ts) ---

export const SEED = 8;
/** The side of a tower's lot, metres: a block is cut into lots about this big. */
export const LOT = 40;
/** Blocks nearer than NEAR to the play area, metres, are the low ones; nearer than CLOSE, lower than its lowest roof. */
export const NEAR = 130;
export const CLOSE = 60;
/** Caps colours: warm orange, sky blue, signal red, green. They colour the daylight on a near white paint. */
export const CAPS = [
  [1, 0.45, 0.12],
  [0.2, 0.6, 1],
  [0.9, 0.15, 0.2],
  [0.25, 0.85, 0.55],
];
/** A lawn's green on the paint, and its height over the street: the lots with no tower, and some round one. */
export const GRASS = [0.22, 0.5, 0.14];
export const TURF = 0.3;
/** The paved walk round a lawn. */
export const LAWN_WALK = 2;
/** The trees' greens. */
export const LEAVES = [
  [0.17, 0.38, 0.11],
  [0.13, 0.3, 0.1],
  [0.24, 0.45, 0.13],
  [0.32, 0.43, 0.12],
];
/** The trees of a park: their pitch, how far in from its edge the first stands, and how far one strays from its place. */
export const TREE_PITCH = 11;
export const TREE_IN = 8;
export const TREE_STRAY = 4;

// --- The cars (traffic.ts) ---

/** How much bigger than a real car (4.4 m) the cars are drawn: they are seen from 100 m up. */
export const SIZE = 1.3;
/** A real car's length. */
export const CAR = 4.4;
/** Cars on the roads round the play area, and on the rest of the grid out to MARKS, fewer to the kilometre. */
export const CARS = 64;
export const FAR_CARS = 160;
/** Crossings a lane of the far grid is cut into: each piece has its own cars, carried back to its start. */
export const PIECE = 4;
/** Seconds of a cycle, of one axis' green (the other's starts half a cycle later), and between the starts of two cars of a queue. */
export const CYCLE = 16;
export const GREEN = 6.5;
export const LAG = 0.4;
/** Cars in a queue at most. */
export const SLOTS = 3;
/** Metres from the stop line to the bumper of the first car waiting, and between the cars of a queue. */
export const STOP_BACK = 4;
export const GAP = 8;
/** Beyond MARKS plus this a car is not drawn (the haze has it), beyond LIT it has no lamps, beyond NEAR_CAR no cabin. */
export const PAST_MARKS = 60;
export const LIT = 260;
export const NEAR_CAR = 90;
/** Taxi yellow, white, black, red, blue, grey. */
export const PAINT = [
  [0.95, 0.62, 0.03],
  [0.9, 0.9, 0.88],
  [0.04, 0.04, 0.045],
  [0.7, 0.05, 0.06],
  [0.08, 0.22, 0.7],
  [0.5, 0.52, 0.55],
];
/** A car's cabin glass, and how much its lamps glow. */
export const CAR_GLASS = [0.1, 0.13, 0.17];
export const CAR_GLOW = 2.5;
/** A car's head and tail lamps. */
export const HEAD_LAMP = [1, 0.95, 0.75];
export const TAIL_LAMP = [1, 0.08, 0.05];
/** How far over the asphalt a car's wheels stand, at SCALE (raised as its square). */
export const CAR_LIFT = 0.12;
