// The control points' buildings on Highline (lot 2, 2026-12-20, decided by the main session after
// the user: "a point more interesting to capture, like a strategic building, not an empty roof"):
// A a radio relay on red's Midtown roof, B a power generator under the plaza's solar roof, C a
// landing pad on blue's Midtown roof. Each solid (brushes.ts: ghost brushes under the drawn mesh,
// added to the room on the tactics page alone) and each with lights in its holder's colour
// (mesh.ts). Metres in Highline's frame: y up, red's base at high z, the mirror line z = 120. A
// and C stand on the two mirrored roofs (x 32..64, z 166..182 and 58..74, top 21.2) between their
// crates (x 40..44 and 56..60); B on the dais (x 34..54, z 112..128, top 17.2) and its mat
// (x 38..50, z 116..124, top 17.3), symmetric across z = 120.
//
// Clear of the route legs (routes/highline.ts, flown by map-report): the middle route runs along
// x 45.5 over both Midtown roofs (z 182 to 167.5 and 58 to 72.5), so A and C keep east of x 47.5;
// on the dais it crosses from (45.5, 127.8) to (38, 109) (and blue's mirror), so B's pieces keep
// east of that line by 1.5 m. Red's route over blue's roof keeps to x 38, west of the crates.

type Vec3 = [number, number, number];
/** A box: its low and its high corners. */
export type Box = [lo: Vec3, hi: Vec3];

/** The roofs' and the dais's tops, and the mat's on the dais. */
export const [ROOF, DAIS, MAT] = [21.2, 17.2, 17.3];

/**
 * The points' middles (data.ts POINTS reads them), red's approach first: A's and C's at x 51, the
 * middle of the roof east of the route's lane, mirrored in z; C's on the pad's deck. B's on the mat
 * at x 49, between the generator and the transformers.
 */
export const RELAY_AT: Vec3 = [51, ROOF, 174];
export const PLANT_AT: Vec3 = [49, MAT, 120];
/** The pad's deck: 8 m (x, the lane and the crate at x 56 either side) by 10 m, 0.9 m over the roof, three steps of 0.3 (STEP_H 0.5) each end. */
export const DECK: Box = [
  [47, ROOF, 61],
  [55, ROOF + 0.9, 71],
];
export const PAD_AT: Vec3 = [51, DECK[1][1], 66];

// ---- A, the radio relay.

/** The mast's concrete footing (drawn), and its brush: the footing's box, 10 m high. */
export const PLINTH: Box = [
  [52.5, ROOF, 176.3],
  [54.7, ROOF + 0.35, 178.5],
];
export const MAST: Box = [
  [52.5, ROOF, 176.3],
  [54.7, ROOF + 12, 178.5],
];
/** The lattice's half width at its feet and at its top, its bays (an X on each face of each). */
export const [MAST_FOOT, MAST_TOP, BAYS] = [0.95, 0.32, 6];
/** The legs' and the braces' radii: thick enough not to shimmer from 70 m up (a pixel ~0.15 m). */
export const [LEG_R, BRACE_R] = [0.09, 0.06];
/**
 * The dishes: height over the roof, radius, yaw (0 faces -z, toward the middle; -PI/2 faces +x),
 * each tipped up 15° so its white face shows to the tactics camera over it.
 */
export const DISHES: [y: number, r: number, yaw: number][] = [
  [7.4, 1.0, 0],
  [9.6, 0.8, -Math.PI / 2],
  [5.4, 0.7, Math.PI / 2],
];
export const DISH_TIP = (15 * Math.PI) / 180;
/** The equipment shed: walls 2.6 m high under a roof 0.2 thick overhanging 0.15 (its brush). */
export const SHED: Box = [
  [47.6, ROOF, 175],
  [51.2, ROOF + 2.8, 178.4],
];
export const SHED_EAVE = 0.15;
/** The battery cabinet against the footing's -z face. */
export const CABINET: Box = [
  [52.9, ROOF, 175.5],
  [54.3, ROOF + 1.3, 176.3],
];

// ---- B, the generator.

/**
 * The generator: 6 m long out of the canopy (x to 52.2) over the dais's east edge (x 54), where a
 * steel frame carries it from the plaza (top 15), so the tactics camera sees most of it; 2.3 m
 * high, 2 m under the canopy. Two brushes: on the dais, and the frame's from the plaza up.
 */
export const PLAZA = 15;
export const GENSET: Box = [
  [50.6, DAIS, 118],
  [56.6, DAIS + 2.3, 122],
];
export const GENSET_ON: Box = [GENSET[0], [54, GENSET[1][1], GENSET[1][2]]];
export const GENSET_OUT: Box = [
  [54, PLAZA, GENSET[0][2]],
  GENSET[1],
];
/** Its exhaust stack at the far end, up past the canopy's top (21.9). */
export const STACK: Box = [
  [55.7, DAIS + 2.3, 121.0],
  [56.14, 23.6, 121.44],
];
/** The canopy's roof (layout.ts): its outline, where the holder's colour runs round its edge. */
export const CANOPY: [x0: number, z0: number, x1: number, z1: number] = [34.6, 112.6, 52.2, 127.4];
/** The two transformer cabinets on the mat, mirrored across z = 120. */
export const TRANSFORMERS: Box[] = [
  [
    [45.8, MAT, 116.2],
    [47.6, MAT + 1.7, 117.6],
  ],
  [
    [45.8, MAT, 122.4],
    [47.6, MAT + 1.7, 123.8],
  ],
];
/** The canopy's posts' tops (layout.ts: x 35..35.8 and 51..51.8, z 113..113.8 and 126.2..127), where the lights stand on its roof. */
export const CANOPY_TOP = 21.9;
export const CANOPY_LAMPS: [number, number][] = [
  [35.4, 113.4],
  [51.4, 113.4],
  [35.4, 126.6],
  [51.4, 126.6],
];

// ---- C, the landing pad.

/** The steps up to the deck at each z end: x 47..53, each 0.3 high, 0.45 deep. */
export const [STEP_X0, STEP_X1, STEP_RISE, STEP_RUN] = [48.5, 53.5, 0.3, 0.45];
/** The fuel tank on the roof east of the deck (along z), its radius, and the crates on the deck. */
export const TANK: Box = [
  [56.4, ROOF, 60.6],
  [58.2, ROOF + 1.75, 64.4],
];
export const CRATES: Box[] = [
  [
    [52.4, DECK[1][1], 62],
    [53.6, DECK[1][1] + 1.2, 63.2],
  ],
  [
    [52.6, DECK[1][1], 63.2],
    [53.5, DECK[1][1] + 0.9, 64.1],
  ],
];
/** The windsock's pole on the deck's north-west corner, its height, and its brush (a post). */
export const SOCK: [x: number, z: number, h: number] = [47.5, 70.5, 3.2];
export const SOCK_POST: Box = [
  [SOCK[0] - 0.1, DECK[1][1], SOCK[1] - 0.1],
  [SOCK[0] + 0.1, DECK[1][1] + SOCK[2], SOCK[1] + 0.1],
];
/**
 * Highline's health pack on blue's roof (map.ts packs, at 48, 21.2, 68) falls under the deck: it
 * goes to the roof's free north-east corner (on the deck, the roof under it would be a ledge in
 * its circle, test/pickups.ts).
 */
export const PACK_UNDER: Vec3 = [48, ROOF, 68];
export const PACK_ON: Vec3 = [57.5, ROOF, 72.2];

// ---- Colours (sRGB 0 to 1, as flag.ts teamRgb()).

export const STEEL_RGB = [0.6, 0.62, 0.64];
export const DARK_RGB = [0.2, 0.22, 0.25];
export const WHITE_RGB = [0.92, 0.92, 0.9];
export const YELLOW_RGB = [0.93, 0.7, 0.12];
export const CONCRETE_RGB = [0.66, 0.65, 0.62];
export const CRATE_RGB = [0.36, 0.42, 0.28];
export const COPPER_RGB = [0.55, 0.36, 0.22];
/** A point nobody holds: its lights a neutral grey (marks.ts NEUTRAL's tone). */
export const NEUTRAL_RGB = [0.78, 0.77, 0.72];
