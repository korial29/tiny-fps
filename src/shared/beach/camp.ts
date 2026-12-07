// Red's camp and debris (docs/BEACH.md): the fallen engine, the fires, the floats, the hearth's
// dais and props, the tarpaulins, the racks' places and the scrap on the strand.
import { box, lay, on, part, pieceOf, type Part, type Piece } from './boxes';
import { METAL, MID, ORANGE, PAINT, RED, STEEL, WOOD, YELLOW, ZED, type Vec3 } from './constants';
import { CAMP, ENGINES, HEARTH } from './frame';
import { FRAMES } from './wreck';
import { walked } from './ground';

/** The engine on the sand, askew: strips across x, each as long as its body is wide there. */
export const FALLEN = Array.from({ length: 6 }, (_, k) => {
  const [x, z, r, , skew] = ENGINES[0];
  const x0 = x - 7.5 + 2.5 * k;
  const mid = z + skew * (x0 + 1.25 - x);
  return lay(
    'fallen',
    x0,
    mid - r - 0.2,
    x0 + 2.5,
    mid + r + 0.2,
    3.5,
    METAL,
    k ? undefined : ORANGE,
  );
});

/**
 * Where it burns, both halves: the foot of each column of smoke (x, y, z), how high it rises, and
 * its radius at the foot and at the top (client/smoke/ draws them). Their flames burn (FLAME).
 * On the back of the fallen engine, which burns, and on the south-west corner of each engine in
 * the lagoon, clear of the jumps over its north half (routes.ts LAGOON). Then a challenge on the
 * ways across, with a way round (the user, 2026-11-29): on each frame fallen in a gap, on its
 * far half from the heap, so the way between them stays open. The bots go round them (nav.ts cuts
 * each one's foot out of its floors).
 */
export const FIRES: number[][] = [
  ...[on(FALLEN[3].brush), [ENGINES[1][0] - 1.5, 1.3, ENGINES[1][1] + 3.5]].map(([x, y, z]) => [
    x,
    y,
    z,
    42,
    1.3,
    7,
  ]),
  // The fires that stood in the air past the hull's broken ends burn on the frames instead.
  ...FRAMES.filter(b => b.min[2] > MID).map(b => [
    (b.min[0] + b.max[0]) / 2,
    b.max[1],
    b.max[2] - 0.8,
    28,
    0.9,
    4,
  ]),
].flatMap(([x, y, z, ...rest]) => [
  [x, y, z, ...rest],
  [x, y, ZED - z, ...rest],
]);
/** Metres the flames at a fire's foot reach out from its middle and up from it: smoke.ts stands three balls of 0.55 m within 0.6 of the foot's radius, up to 2.3 m. */
export const FLAME = [0.55, 2.3];

/** The engine in the lagoon off the tail's end, awash: its back 1.4 m over the water. */
export const ENGINE = (() => {
  const [x, z, r, l] = ENGINES[1];
  return part('engine', box(x - r, -5, z - l / 2, x + r, 1.4, z + l / 2, METAL, ORANGE));
})();
/**
 * Skin afloat between the shallows and that engine: the first runs aground where the water is knee
 * deep. A third lies aground under the tear in the tail's flank, 2.05 m under its lower deck: the
 * hands reach the deck from it and the hanging body clears it.
 */
export const FLOATS = [
  part('float', box(16, -1.6, 141, 22, 0.35, 144, METAL)),
  part('float', box(10, -0.2, 138, 13, 0.5, 141, METAL)),
  part('float', box(23, -1.6, 132.6, 26, 0.2, 135, METAL)),
];

/** The camp: the flag's step before the hearth, a tarpaulin over the camp's racks. */
const [HX, HZ] = HEARTH;
export const DAIS = part(
  'dais',
  // A hatch cover lying on the sand: a raised step read as a floor floating over it (the user, 2026-11-25).
  box(HX - 2, CAMP - 0.5, HZ - 10, HX + 2, CAMP + 0.05, HZ - 6, PAINT, RED),
);
/**
 * What the survivors keep round their hearth, on the camp's level sand (FLATS), drawn only and
 * walked through: no brush, so nothing new stands in the way (the user, 2026-11-27). Each box is
 * where its piece is drawn, its long side along the piece: the hearth's ring of stones, the logs
 * sat on round it, a pile of firewood, woven mats, and a rack of fish drying beside the flag. Its flames burn nobody: they are drawn only (client hulk/camp.ts, Decor.blazes).
 */
/** The kinds drawn only: no brush under them. */
export const PROPS = ['hearth', 'log', 'wood', 'mat', 'drying'];
const prop = (kind: string, x0: number, z0: number, x1: number, z1: number, h: number): Piece => ({
  kind,
  min: [HX + x0, CAMP, HZ + z0],
  max: [HX + x1, CAMP + h, HZ + z1],
});
const HEARTH_PROPS = [
  prop('hearth', -0.9, -0.9, 0.9, 0.9, 0.6),
  // Off any line: each log, mat and the rack is turned askew as it is drawn too.
  prop('log', -2.8, -1.2, -2.4, 0.6, 0.42),
  prop('log', 2, -0.5, 2.4, 1.3, 0.42),
  prop('log', -1.6, 2, 0.6, 2.4, 0.42),
  prop('wood', 2.7, 2.2, 3.9, 3.2, 0.5),
  prop('mat', -5.6, 2.3, -3.4, 5.1, 0.03),
  prop('mat', 3.3, 3.5, 5.2, 6.1, 0.03),
  prop('mat', -1.1, 3.5, 1, 5.4, 0.03),
  prop('drying', -7.6, -4.7, -4.4, -3.9, 1.9),
];
/**
 * A crate on the sand with a pack on it: its top 0.1 m over the highest sand under it, so a player
 * runs over it without a jump from its low side too (under STEP_H; the user, 2026-11-27).
 */
const crate = (x: number, z: number) => lay('crate', x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0.1, WOOD);
/** A metal plate on the sand with a pack on it, as low as a crate for the same reason. */
const plate = (x0: number, z0: number, x1: number, z1: number) =>
  lay('panel', x0, z0, x1, z1, 0.1, METAL);
/** The top of the camps' tarpaulins: their hems hang from it (client paint.ts TARP_GLSL). */
export const AWNING = CAMP + 3.75;
/** A tarpaulin on four poles 3.6 m high (the user, 2026-11-26: taller), wider than deep: no pole on a diagonal of the crate under it, where it would hide the rack from a spawn. */
export const shelter = (x: number, z: number): Part[] =>
  [
    box(x - 2.6, AWNING - 0.15, z - 2.1, x + 2.6, AWNING, z + 2.1, PAINT, RED),
    ...[-1, 1].flatMap(a =>
      [-1, 1].map(b =>
        box(
          x + 2.5 * a - 0.1,
          CAMP - 0.5,
          z + 2 * b - 0.1,
          x + 2.5 * a + 0.1,
          CAMP + 3.6,
          z + 2 * b + 0.1,
          STEEL,
        ),
      ),
    ),
  ].map(b => part('shelter', b));
/**
 * A rack standing on the sand as it is walked there: no crate under it, which a player running at
 * the rack had to jump onto (the user, 2026-11-27).
 */
const sand = (x: number, z: number): Vec3 => [x, walked(x, z), z];
// The rail rack 5 m up the strand from where its crate stood at (33, 153): the bare sand there is
// within 0.3 m of the water.
export const [GUNS, BLADES] = [sand(49, 221), sand(71, 221)];
export const [RIFLES, RAILS] = [sand(84, 185), sand(38, 156)];
/** The rocket launcher's, on the open sand between the camp and the wreck's wing. */
export const ROCKETS = sand(52, 180);
/**
 * The flak super shotgun's (the user, 2026-12-06), on the open strand between the camp and the
 * rifle's trees: clear of the crates, plates and covers, off any line of the other racks.
 */
export const FLAKS = sand(60, 199);

/** The debris between the camp and the wing, a line to run: a panel, a container, the landing gear, a second container, the wing. */
// The panel and the first container are lower than they were on the camp's level sand: the dunes
// stand higher here, and the jumps keep their steps.
export const PANEL = lay('panel', 67, 184.5, 70.5, 188, 0.65, METAL);
export const CONTAINER = lay('container', 68.5, 176, 71.1, 182, 1.875, METAL, ORANGE);
export const GEAR = lay('gear', 68.6, 170.6, 71, 173, 2.9, STEEL, YELLOW);
/** A second container, between the landing gear and the wing's second break. */
export const LAST = lay('container', 64, 164.5, 67.5, 168, 2.6, METAL, ORANGE);
export const BOGIE = lay('gear', 67.6, 169.6, 72, 170.6, 1.2, STEEL);

/** What else lies about red's half, most with a pack on it. */
export const SCRAP = {
  camp: [crate(76, 213), crate(40, 217)],
  west: [
    // On the open strand between the camp and the field of debris.
    plate(44.5, 191.5, 47.5, 194.5),
    lay('container', 33, 173.7, 39, 176.3, 2.2, METAL, ORANGE),
    plate(41, 163.5, 44, 166.5),
    // In the shallows: as high as it was, its top over the water.
    lay('panel', 25.5, 159.5, 28.5, 162.5, 0.5, METAL),
    plate(50.5, 139.5, 53.5, 142.5),
    // Against the flank under the tear of the lower deck: the way up to it.
    lay('container', 49.5, 132.4, 52.5, 135, 2.6, METAL, ORANGE),
  ],
  east: [
    plate(58.5, 140.5, 61.5, 143.5),
    crate(80, 171),
    crate(85.5, 165),
    crate(84, 153),
    plate(84.5, 141.5, 87.5, 144.5),
  ],
  // Skin standing in the sand: cover on the open strand, nothing to stand on.
  cover: [
    lay('panel', 78, 156.6, 83, 157, 2.6, METAL),
    lay('panel', 30, 166.6, 35, 167, 2.2, METAL),
    lay('container', 76, 190, 82, 192.6, 2.6, METAL, ORANGE),
  ],
};

/**
 * The camp's pieces in the order the scenery lists them (level.ts LAYOUT): the fallen engine, the
 * one in the lagoon, the floats, the dais, what is round the hearth, the debris, then the scrap.
 */
export const CAMP_PIECES: Piece[] = [
  ...[...FALLEN, ENGINE, ...FLOATS, DAIS].map(pieceOf),
  ...HEARTH_PROPS,
  ...[PANEL, CONTAINER, GEAR, LAST, BOGIE, ...Object.values(SCRAP).flat()].map(pieceOf),
];
