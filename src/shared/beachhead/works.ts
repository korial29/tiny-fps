// The landing's works (docs/ASSAULT.md "The blockout", "The bunkers", "The summit"): the seawall,
// the two casemates on their spurs, the sandbags along the trench under the crest, the command post
// on the plateau, the headlands closing the beach and the wall behind the rear. Each is a set of
// ghost boxes a body meets; the scenery (client/beachhead/) draws them round (the user, 2026-12-19:
// no cubes or boxes on this map). No Math.sin nor Math.cos: host and clients build the same boxes.
// No DOM, no Node API.
import { STONE } from '../beach/constants';
import { TEX } from '../types';
import { box, ghost } from '../beach/boxes';
import { noise } from '../maths/noise';
import type { Brush } from '../world';
import { CLIFFS } from './climb';
import { BAG, bagBoxes } from './cover';
import { BUNKERS, CASEMATE, FRAME, POST, SEAWALL, TRENCH } from './frame';
import { SCREE } from './scree';
import { FLOORS, gy, headRise, LIP, trenchX } from './ground';

// ---------------------------------------------------------------------------------------------
// The seawall.

/** The seawall's line at z: its middle's x. */
export const wallX = (z: number): number =>
  SEAWALL.x + SEAWALL.wave * (2 * noise(z / 23, 7.5, 71) - 1);
/** Metres along z between two of the seawall's boxes. */
export const WALL_STEP = 2;
/** The runs of the seawall along z, z0 and z1, between its gaps and the headlands. */
export const WALL_RUNS: [number, number][] = (() => {
  const runs: [number, number][] = [];
  let z = -4;
  for (const [g0, g1] of SEAWALL.gaps) {
    runs.push([z, g0]);
    z = g1;
  }
  runs.push([z, FRAME.wide + 4]);
  return runs;
})();
/** The sand at the seawall's foot on the beach's side, and its top. */
export const wallFoot = (z: number): number => gy(wallX(z) - SEAWALL.thick / 2, z);
export const wallTop = (z: number): number => wallFoot(z) + SEAWALL.high;

const SEAWALL_BOXES: Brush[] = WALL_RUNS.flatMap(([z0, z1]) => {
  const n = Math.max(1, Math.round((z1 - z0) / WALL_STEP));
  return Array.from({ length: n }, (_, k) => {
    const [a, b] = [z0 + ((z1 - z0) * k) / n, z0 + ((z1 - z0) * (k + 1)) / n];
    const m = (a + b) / 2;
    const x = wallX(m);
    const h = SEAWALL.thick / 2;
    return ghost(box(x - h, wallFoot(m) - 0.6, a, x + h, wallTop(m), b, TEX.CONCRETE));
  });
});

// ---------------------------------------------------------------------------------------------
// The casemates.

/** A bunker's gun: its pivot (at the slit's inner face, a gunner's shoulder high) over the floor and back from the front wall's inner face. */
export const GUN = { up: 1.4, back: 0 };

/**
 * One casemate's boxes, at (bx, bz) on its floor `f` (CASEMATE's frame): the front's lower wall
 * and its bulge, the slit's cheeks, the lip over the slit, the side walls, the back wall either
 * side of the door and its lintel, the roof and its visor.
 */
export const casemate = (bx: number, bz: number, f: number): Brush[] => {
  const { inside, wall, side, bulge, apron, sill, slit, slitHalf, ceil, roof, visor, door, doorH } =
    CASEMATE;
  const [x0, x1, hz] = [bx + inside[0], bx + inside[1], inside[2]];
  const [ox0, ox1, oz] = [x0 - wall, x1 + side, hz + side];
  const low = f - 0.6;
  const b = (a: number, c: number, d: number, e: number, g: number, h: number) =>
    ghost(box(a, c, bz + d, e, g, bz + h, TEX.CONCRETE));
  return [
    // The front under the slit, and the low apron of its round bulge.
    b(ox0, low, -oz, x0, f + sill, oz),
    // The slit lets bolts and sight through, no body in or out: a bound (Brush.sheer) as low as the
    // sill to a shot, endless to a body. Since it was cut down (2026-12-22) a man fitted through.
    { ...b(ox0, low, -slitHalf, ox0 + 0.2, f + sill, slitHalf), sheer: true, slick: true },
    b(ox0 - bulge, low, -hz * 0.6, ox0, f + apron, hz * 0.6),
    // Either side of the slit, and the lip over it.
    b(ox0, low, -oz, x0, f + ceil, -slitHalf),
    b(ox0, low, slitHalf, x0, f + ceil, oz),
    b(ox0, f + sill + slit, -slitHalf, x0, f + ceil, slitHalf),
    // The side walls.
    b(x0, low, -oz, x1, f + ceil, -hz),
    b(x0, low, hz, x1, f + ceil, oz),
    // The back wall, its door and the lintel.
    b(x1, low, -oz, ox1, f + ceil, -door / 2),
    b(x1, low, door / 2, ox1, f + ceil, oz),
    b(x1, f + doorH, -door / 2, ox1, f + ceil, door / 2),
    // The roof, its brow out over the front.
    b(ox0 - visor, f + ceil + roof - CASEMATE.brow, -oz, ox0, f + ceil + roof, oz),
    b(ox0, f + ceil, -oz, ox1, f + ceil + roof, oz),
  ];
};

/** A casemate's lips, each its two ends x and z, from the front's corner out (CASEMATE.wings). */
export const wingsOf = (bx: number, bz: number): [number, number][][] =>
  [-1, 1].map(s => CASEMATE.wings.map(([x, z]): [number, number] => [bx + x, bz + s * z]));
/** A lip's half thickness and its batter (drawn: metres a metre). */
export const WING = { half: 0.25, batter: 0.12 };
/** A lip's top at (x, z) of a casemate's lip on side `s` (±1 in z): CASEMATE.lip over the ground before it, over the berm behind it. */
export const wingTop = (x: number, z: number, s: number): number => {
  const [nx, nz] = [LIP.n[0], s * LIP.n[1]];
  return Math.max(
    gy(x - nx * 0.7, z - nz * 0.7) + CASEMATE.lip,
    gy(x + nx * 0.5, z + nz * 0.5) + 0.15,
  );
};

/** The points `step` apart along a line through `pts`. */
export const along = (pts: [number, number][], step = BAG.step): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 1; i < pts.length; i++) {
    const [[ax, az], [bx, bz]] = [pts[i - 1], pts[i]];
    const n = Math.max(1, Math.ceil(Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
  }
  return out;
};

/** A lip's boxes, BAG.step apart along it. */
const wingBoxes = (w: [number, number][], s: number): Brush[] =>
  along(w).map(([x, z]) => {
    const h = WING.half + 0.06;
    const g = gy(x, z);
    return ghost(box(x - h, g - 1, z - h, x + h, wingTop(x, z, s), z + h, TEX.CONCRETE));
  });

const CASEMATES: Brush[] = BUNKERS.flatMap(([bx, bz], k) => [
  ...casemate(bx, bz, FLOORS[k]),
  ...wingsOf(bx, bz).flatMap((w, j) => wingBoxes(w, j === 0 ? -1 : 1)),
]);

// ---------------------------------------------------------------------------------------------
// The trench's rims: two courses of sandbags on the sea's side (the parapet), broken where the
// bunkers' passages come in, one on the back (the parados); none where it opens into a gully (ground.ts).

/** The parapet's runs along z: z0 and z1. */
export const PARAPET_RUNS: [number, number][] = [
  [TRENCH.from + 1, 9],
  [31, 33.5],
  // Short of the bunkers' wire, the way round it 2 m wide (2026-12-22).
  [38.5, 43],
  [77, 81.5],
  [86.5, 89],
  [111, TRENCH.to - 1],
];
/** The back rim's runs, one bag high: unbroken between the gullies (the passages come in from the sea's side). */
export const PARADOS_RUNS: [number, number][] = [
  [TRENCH.from + 1, 9],
  [31, 49],
  [71, 89],
  [111, TRENCH.to - 1],
];
/**
 * A rim's line: x and z every BAG.step along z, on the trench's sea-side rim (`side` -1, the
 * parapet) or its back rim (1, the parados).
 */
export const parapetLine = ([z0, z1]: [number, number], side = -1): [number, number][] => {
  const n = Math.max(1, Math.ceil((z1 - z0) / BAG.step));
  return Array.from({ length: n + 1 }, (_, k) => {
    const z = z0 + ((z1 - z0) * k) / n;
    return [trenchX(z) + side * (TRENCH.half + TRENCH.wall * 0.8), z];
  });
};
const PARAPET: Brush[] = [
  ...PARAPET_RUNS.flatMap(r => bagBoxes(parapetLine(r), 2 * BAG.course)),
  ...PARADOS_RUNS.flatMap(r => bagBoxes(parapetLine(r, 1), BAG.course)),
];

// ---------------------------------------------------------------------------------------------
// The command post.

/**
 * The command post: a round concrete tower `r` m round and `high` m high on the plateau, a ring of
 * sandbags `ring` m round it with four ways in (`gap` m wide, toward ±x and ±z), a mast, a dish and
 * a flag on its roof (drawn only).
 */
export const CP = { r: 3.2, high: 4.4, ring: 8.5, gap: 2.6, mast: 9, ground: gy(POST[0], POST[1]) };

/** The tower's boxes: three crossed slabs round its middle, an octagon. */
const TOWER: Brush[] = [
  [CP.r, CP.r * 0.41],
  [CP.r * 0.71, CP.r * 0.71],
  [CP.r * 0.41, CP.r],
].map(([a, c]) =>
  ghost(
    box(
      POST[0] - a,
      CP.ground - 0.6,
      POST[1] - c,
      POST[0] + a,
      CP.ground + CP.high,
      POST[1] + c,
      TEX.CONCRETE,
    ),
  ),
);
/** The ring's bags' runs, each a list of points round the tower: four quarter arcs between the gaps. */
export const RING_RUNS: [number, number][][] = [0, 1, 2, 3].map(q => {
  // Each quarter from just past one gap to just short of the next, by the rational parameter.
  const t = (CP.gap / 2 + 0.3) / CP.ring;
  const n = Math.ceil((CP.ring * 1.4) / BAG.step);
  return Array.from({ length: n + 1 }, (_, k) => {
    // The half angle's tangent from tan(a0 / 2) to tan((π/2 - a0) / 2): a0 the gap's half angle.
    const [lo, hi] = [t / 2, (1 - t / 2) / (1 + t / 2)];
    const u = lo + ((hi - lo) * k) / n;
    const [c, s] = [(1 - u * u) / (1 + u * u), (2 * u) / (1 + u * u)];
    const [dx, dz] = [
      [c, s],
      [-s, c],
      [-c, -s],
      [s, -c],
    ][q];
    return [POST[0] + CP.ring * dx, POST[1] + CP.ring * dz];
  });
});
const RING: Brush[] = RING_RUNS.flatMap(r => bagBoxes(r, BAG.courses * BAG.course));

// ---------------------------------------------------------------------------------------------
// The bounds.

/**
 * The headlands' rocks, x, z, radius, height and seed (blockOf()'s form): a mass of granite past
 * each end of the beach, out into the sea and up the hill, a row of boulders at the wall and a row
 * of crags behind it, low by the beach (10 to 12 m over the sand) and rising only behind the
 * hill's foot (headRise(), the main session, 2026-12-19: the green hill dominates the sea view). Drawn only: the walls in them (BOUNDS)
 * close the beach, a rock's face standing about on them (massed() boxes on this slope ran to
 * hundreds a rock).
 */
export const HEADLANDS: number[][] = [-1, 1].flatMap((side, e) => {
  const z = (d: number) => (side < 0 ? -d : FRAME.wide + d);
  const rise = (x: number) => headRise(x);
  const front = Array.from({ length: 16 }, (_, k) => {
    const x = -12 + k * 12 + (k % 2) * 3;
    const r = 6 + ((k * 5) % 4);
    return [x, z(6 + (k % 3)), r, 4 + (k % 3) + 6 * rise(x), 501 + e * 28 + k];
  });
  const back = Array.from({ length: 12 }, (_, k) => {
    const x = -6 + k * 16;
    return [x, z(16), 10 + ((k * 3) % 4), 5 + (k % 3) + 10 * rise(x), 517 + e * 28 + k];
  });
  return [...front, ...back];
});

/** A wall nobody passes (Brush.sheer): the beach's ends in the headlands and the rear behind the crest. */
const sheer = (x0: number, z0: number, x1: number, z1: number): Brush => ({
  ...ghost(box(x0, -20, z0, x1, 60, z1, STONE)),
  slick: true,
  sheer: true,
});
const BOUNDS: Brush[] = [
  sheer(-130, -4, FRAME.rear + 4, -2),
  sheer(-130, FRAME.wide + 2, FRAME.rear + 4, FRAME.wide + 4),
  sheer(FRAME.rear, -4, FRAME.rear + 2, FRAME.wide + 4),
];

/** Every box of the works. */
export const WORKS: Brush[] = [
  ...SEAWALL_BOXES,
  ...CLIFFS,
  ...SCREE,
  ...CASEMATES,
  ...PARAPET,
  ...TOWER,
  ...RING,
  ...BOUNDS,
];
