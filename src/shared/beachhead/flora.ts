// The landing's dune and what grows on it (the user, 2026-12-21: "add trees and vegetation", "put
// clumps of trees and handle them like in Landfall to avoid lag", "on the hill, put clumps of
// ferns", "the hill should be a vegetated dune: sand with ferns, and patches of grass here and
// there at its summit", "like the beaches of Normandy"). The hill is sand (beachhead/level.ts
// COVE), grass in patches toward its top (turfAt()); ferns in clumps over the whole dune, gaps
// between them; a few clumps of trees toward the crest and in the rear, each a mass of leaves heaped
// over the ground as Landfall's forest is (its canopy: drawn at every distance, solid),
// palms in it with their crowns out and a wall of ferns round its foot. Never in a gully, on a leg climbed from
// the beach (beachhead.test.ts), in the trench, round a bunker or along its passage, round the
// command post or by a spawn, a rack or a pickup (`keep`); nothing tall in a gun's fire lanes onto
// the beach (lanes()). From the integer hash and the shared noise: the host and every client agree.
// No DOM, no Node API.
import { box, ghost } from '../beach/boxes';
import { WOOD } from '../beach/constants';
import { hash } from '../maths/hash';
import { noise } from '../maths/noise';
import type { Brush } from '../world';
import { BUNKERS, CASEMATE, FRAME, GULLIES, GULLY, POST, SEAWALL } from './frame';
import { onRock } from './cliff';
import { CLIMBS } from './climb';
import { offTrench } from './dig';
import { FLOORS, gy } from './ground';
import { inWire } from './wires';
import { HEADLANDS } from './heads';
import { CP, GUN } from './works';

const sm = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

/**
 * Where trees and ferns may stand: x from `from` (past the seawall's foot) to `to` (short of the
 * rear's wall), z within `edge` of the headlands' walls. Metres kept from a gully's wall (a fern
 * from its floor only, `floor` past it), from the cliffs' rock and the barbed wire, from the trench's line, from a bunker's middle and along
 * its passage, from the command post's ring, from the legs and from a `keep` point; and the rear's
 * yard (x0, z0, x1, z1), where the defenders spawn and arm, kept bare. A fern also keeps `rim` m
 * off the trench's line and `stand` m off STANDS.
 */
export const FLORA = {
  from: 77,
  to: 173,
  edge: 4,
  gully: 1,
  floor: 2,
  rock: 0.8,
  wire: 0.8,
  trench: 2.3,
  bunker: 14,
  passage: [126, 5],
  post: 5,
  leg: 3.5,
  keep: 4,
  yard: [150, 34, 174, 86],
  rim: 2.3,
  stand: 3,
};

/**
 * Where a player stands and looks out over the dune (the user, 2026-12-22: no giant fronds in the
 * face): the plateau's edge and its rear, x and z, kept `stand` m clear of ferns; and the trench's
 * rim, where its defenders stand, kept `rim` m either side of its line.
 */
export const STANDS: [number, number][] = [
  [128, 52],
  [128, 30],
  [148, 40],
  [128, 68],
  [128, 90],
  [148, 80],
];

/** The legs climbed from the beach (beachhead.test.ts): up each gully, then from its head to the command post; and the defenders' ways down. */
const LEGS: [number, number, number, number][] = [
  ...GULLIES.flatMap((g): [number, number, number, number][] => [
    [30, g, 124, g],
    [124, g, POST[0] - 6, POST[1]],
  ]),
  // And the defenders' ways from the rear's yard to each bunker's passage (the user, 2026-12-22:
  // a bot stuck by the thickets; none stands across them).
  ...BUNKERS.map(([, bz]): [number, number, number, number] => [
    FLORA.yard[0],
    bz,
    FLORA.passage[0],
    bz,
  ]),
];

/**
 * Where no fern grows on the sand before the cliffs (the user, 2026-12-22: the climbs read at a glance
 * from the beach): `wide` m either side of the way up to each climb's foot, and of the line from the
 * middle gap to the south bunker's headland.
 */
const VIEWS = {
  wide: 4.6,
  lines: [
    ...CLIMBS.map(({ foot }) => [FLORA.from - 3, foot[2], foot[0], foot[2]]),
    [FLORA.from - 3, 49, 90, 42],
    // Past the mouth of that chimney, toward the middle climb.
    [FLORA.from + 3, 51.5, 79, 52],
  ],
};

/** The distance from (x, z) to the segment, and how far along it (0 to 1) its nearest point is. */
const seg = (x: number, z: number, [ax, az, bx, bz]: number[]): [number, number] => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
  return [Math.hypot(x - ax - dx * t, z - az - dz * t), t];
};

/** Whether (x, z) is clear for a tree clump (`fern` false) or a fern, `m` metres more kept from everything. */
export const open = (x: number, z: number, keep: readonly number[][], fern = false, m = 0) => {
  const f = FLORA;
  if (x < f.from || x > f.to || z < f.edge || z > FRAME.wide - f.edge) {
    return false;
  }
  if (onRock(x, z, f.rock + m) || inWire(x, z, f.wire + m)) {
    return false;
  }
  const wide = fern ? GULLY.half + f.floor : GULLY.half + GULLY.wall + f.gully;
  if (x < GULLY.to + 4 && GULLIES.some(g => Math.abs(z - g) < wide + m)) {
    return false;
  }
  if (fern && VIEWS.lines.some(l => seg(x, z, l)[0] < VIEWS.wide)) {
    return false;
  }
  if (
    fern &&
    (offTrench(x, z) < f.rim || STANDS.some(([u, v]) => Math.hypot(x - u, z - v) < f.stand))
  ) {
    return false;
  }
  if (offTrench(x, z) < f.trench + m) {
    return false;
  }
  for (const [bx, bz] of BUNKERS) {
    if (Math.hypot(x - bx, z - bz) < f.bunker + m) {
      return false;
    }
    if (x > bx && x < f.passage[0] && Math.abs(z - bz) < f.passage[1] + m) {
      return false;
    }
  }
  if (Math.hypot(x - POST[0], z - POST[1]) < CP.ring + f.post + m) {
    return false;
  }
  if (LEGS.some(l => seg(x, z, l)[0] < f.leg + m)) {
    return false;
  }
  if (keep.some(([kx, kz]) => Math.hypot(x - kx, z - kz) < f.keep + m)) {
    return false;
  }
  const [x0, z0, x1, z1] = f.yard;
  if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m) {
    return false;
  }
  // Out of the headlands' rocks.
  return HEADLANDS.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + 0.5 + m);
};

/** The bunkers' guns' muzzles' places: x, y and z (level.ts AssaultDef's guns). */
const GUNS = BUNKERS.map(([bx, bz], k) => [
  bx + CASEMATE.inside[0] + GUN.back,
  FLOORS[k] + GUN.up,
  bz,
]);

/**
 * Each gun's fire lanes onto the beach (the user, 2026-12-21: clumps may hide runners partly, the
 * lanes stay open between them): to a runner's chest `chest` m up on the sand at x `at` every
 * `every` m along z, and in each gap of the seawall; `half` m either side of each lane kept clear,
 * `under` m under it.
 */
export const LANES = { at: 50, every: 10, chest: 1.2, half: 2.5, under: 0.6 };
const TARGETS: [number, number][] = [
  ...Array.from({ length: 12 }, (_, k): [number, number] => [LANES.at, 5 + k * LANES.every]),
  ...SEAWALL.gaps.map(([z0, z1]): [number, number] => [SEAWALL.x + 2, (z0 + z1) / 2]),
];
const LINES = GUNS.flatMap(([gx, gyy, gz]) =>
  TARGETS.map(([tx, tz]) => [gx, gz, tx, tz, gyy, gy(tx, tz) + LANES.chest]),
);

/** Whether something whose top is `high` m over the ground at (x, z) stays out of every gun's fire lanes. */
export const lanes = (x: number, z: number, high: number): boolean => {
  const top = gy(x, z) + high;
  return LINES.every(([ax, az, bx, bz, ay, by]) => {
    const [d, t] = seg(x, z, [ax, az, bx, bz]);
    return d > LANES.half || t <= 0 || t >= 1 || top + LANES.under < ay + (by - ay) * t;
  });
};

/**
 * The grass in patches toward the dune's top (turfAt()): none below x `from`, all its share past
 * `full`; a patch where the noise `size` m across passes `cut`, its edge `soft` wide. Past the rear's
 * wall the land turns to grass over `inland` m: the dune is the coast's, the fields behind green.
 */
export const TURF = { from: 116, full: 132, size: 9, cut: 0.45, soft: 0.1, inland: 10 };
/** How much grass (0 to 1) there is on the dune's sand at (x, z): patches here and there at its top. */
export const turfAt = (x: number, z: number): number => {
  // Trodden earth on the trenches' floors and banks.
  if (x < FRAME.rear && offTrench(x, z) < 1.5) {
    return 0;
  }
  const up = sm((x - TURF.from) / (TURF.full - TURF.from));
  const n = 0.65 * noise(x / TURF.size, z / TURF.size, 161) + 0.35 * noise(x / 3.5, z / 3.5, 163);
  return Math.max(up * sm((n - TURF.cut) / TURF.soft), sm((x - FRAME.rear) / TURF.inland));
};

/**
 * The thickets: small bits of dense forest here and there on the dune (the user, 2026-12-22: "by
 * clumps of trees I meant small bits of dense forest here and there"; no mass of leaves under them),
 * on its flanks and in its rear from x `from`: their middles tried every `cell` m, shaken, `empty`
 * of the squares left out, at least `gap` m of open ground between two, each `r` m across (a range),
 * its middle open(), each palm `edge` m inside what open() allows (the thicket takes the room's
 * shape). Kept when `least` palms fit in it.
 */
// Smaller and nearer each other since the trenches took the dune's back (2026-12-22): 11 m, 7 m, 6 to 8.5 m
// before; the ferns' clumps too.
// Thickened a little (the user, 2026-12-22: "oui épaissir un peu"): wider, more palms, a fringe.
export const CLUMPS = { from: 100, cell: 4, empty: 0, gap: 5, r: [5, 8], edge: 0.5, least: 8 };
/** A thicket: x and z of its middle, its radius and a seed. */
export type Clump = [x: number, z: number, r: number, s: number];

/** Every 2 m lattice point within `r` of (x, z). */
const disc = (x: number, z: number, r: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = Math.floor((x - r) / 2); i <= Math.ceil((x + r) / 2); i++) {
    for (let j = Math.floor((z - r) / 2); j <= Math.ceil((z + r) / 2); j++) {
      if (Math.hypot(2 * i - x, 2 * j - z) <= r) {
        out.push([2 * i, 2 * j]);
      }
    }
  }
  return out;
};

/**
 * A thicket's palms (Landfall's, client/palms/; the user, 2026-12-21: palms fit here): tried `tries`
 * times, within its radius, at least `gap` m apart (a body walks between two trunks: the bots too),
 * of a size in `size` (several heights), `high` m tall at size 1 to the crown's top (client/palms/
 * build.ts: 9 to 14 m of trunk at its level of detail 1), its crown `crown` m out from its trunk;
 * trunk radius `r`, and the trunk's box `solid` m over the ground.
 */
export const TREES = {
  tries: 160,
  gap: 2.6,
  size: [0.55, 1.2],
  high: 16,
  crown: 4,
  r: [0.2, 0.3],
  solid: 4,
};
/** A palm: x, z, its size, a seed and its trunk's radius. */
export type Tree = [x: number, z: number, size: number, s: number, r: number];

/** Whether a palm at (x, z) of size `k` keeps its trunk and its crown out of every gun's fire lanes. */
const clear = (x: number, z: number, k: number) =>
  [0, 1, 2, 3, 4].every(q =>
    lanes(
      x + (q ? TREES.crown * Math.cos((q * Math.PI) / 2) : 0),
      z + (q ? TREES.crown * Math.sin((q * Math.PI) / 2) : 0),
      TREES.high * k,
    ),
  );

/** The palms of the thicket `c` that fit, smaller where a big one would reach a fire lane. */
const treesOf = ([x, z, r, s]: Clump, keep: readonly number[][]): Tree[] => {
  const out: Tree[] = [];
  for (let k = 0; k < TREES.tries; k++) {
    const h = (c: number) => hash(s, k, 145 + c);
    const [a, d] = [2 * Math.PI * h(0), r * Math.sqrt(h(1))];
    const [px, pz] = [x + d * Math.cos(a), z + d * Math.sin(a)];
    if (
      !open(px, pz, keep, false, CLUMPS.edge) ||
      STANDS.some(([u, v]) => Math.hypot(u - px, v - pz) < FLORA.stand + TREES.crown) ||
      out.some(([u, v]) => Math.hypot(u - px, v - pz) < TREES.gap)
    ) {
      continue;
    }
    const [lo, hi] = TREES.size;
    // Bigger toward the middle, so the thicket rises to a crown.
    let size = lo + (hi - lo) * (0.35 * h(2) + 0.65 * (1 - d / r));
    while (size >= lo && !clear(px, pz, size)) {
      size -= 0.1;
    }
    if (size >= lo) {
      const t = TREES.r[0] + (TREES.r[1] - TREES.r[0]) * h(3);
      out.push([px, pz, size, s * 128 + k, t]);
    }
  }
  return out;
};

/** The thickets where open() allows them and their palms, `keep` the points kept clear. */
export const clumpsOf = (keep: readonly number[][]): { clumps: Clump[]; trees: Tree[] } => {
  const [clumps, trees]: [Clump[], Tree[]] = [[], []];
  const { from, cell, empty, gap, r: rs, least } = CLUMPS;
  for (let i = 0; i * cell < FLORA.to - from; i++) {
    for (let j = 0; j * cell < FRAME.wide; j++) {
      const h = (k: number) => hash(i * 64 + j, k, 141);
      if (h(0) < empty) {
        continue;
      }
      const [x, z] = [from + (i + 0.2 + 0.6 * h(1)) * cell, (j + 0.2 + 0.6 * h(2)) * cell];
      const r = rs[0] + (rs[1] - rs[0]) * h(3);
      const c: Clump = [x, z, r, 300 + i * 64 + j];
      if (clumps.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r + gap)) {
        continue;
      }
      if (!open(x, z, keep)) {
        continue;
      }
      const own = treesOf(c, keep);
      if (own.length >= least) {
        clumps.push(c);
        trees.push(...own);
      }
    }
  }
  return { clumps, trees };
};

/**
 * The fern clumps: their middles tried every `cell` m, shaken, `empty` of the squares left bare (the
 * gaps between the clumps), each `r` m across (a range), a fern every `step` m in it, shaken, thinner
 * toward its edge; `high` m to a fern's fronds' tips; `big` of them banana plants. And the
 * undergrowth of each thicket, out to `wall` m past its edge (a fringe), `trunk` m off each palm,
 * its greens `under` as bright in the palms' shade, its banana plants `tall` times their size.
 */
export const FERNS = {
  cell: 7,
  empty: 0.2,
  r: [2.2, 4],
  step: 1.4,
  high: 1.9,
  big: 0.15,
  wall: 2,
  under: 0.62,
  tall: 1.35,
  trunk: 0.9,
};
/** A fern: x, z, kind (0 a fern, 1 a banana plant), a seed, and 1 in the open or 0 under a thicket's palms. */
export type Fern = [x: number, z: number, big: number, s: number, open: number];

/** The ferns: the clumps where open() allows them, and the undergrowth of each thicket (`clumps`, its palms `trees`). */
export const fernsOf = (
  keep: readonly number[][],
  clumps: readonly Clump[],
  trees: readonly Tree[],
): Fern[] => {
  const out: Fern[] = [];
  const inClump = (x: number, z: number) =>
    clumps.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + FERNS.wall + 1);
  const fits = (x: number, z: number) =>
    open(x, z, keep, true) && lanes(x, z, FERNS.high) && !inClump(x, z);
  const { cell, empty, r, step } = FERNS;
  for (let i = 0; i * cell < FLORA.to - FLORA.from + cell; i++) {
    for (let j = 0; j * cell < FRAME.wide; j++) {
      const h = (k: number) => hash(i * 128 + j, k, 147);
      if (h(0) < empty) {
        continue;
      }
      const [x, z] = [FLORA.from + (i + 0.2 + 0.6 * h(1)) * cell, (j + 0.2 + 0.6 * h(2)) * cell];
      const rr = r[0] + (r[1] - r[0]) * h(3);
      const n = Math.ceil(rr / step);
      for (let a = -n; a <= n; a++) {
        for (let b = -n; b <= n; b++) {
          const g = (k: number) => hash(i * 128 + j, (a + n) * 32 + b + n, 149 + k);
          const [u, v] = [x + (a + g(0) - 0.5) * step, z + (b + g(1) - 0.5) * step];
          const e = Math.hypot(u - x, v - z) / rr;
          if (e < 1 && g(2) > 0.15 + 0.6 * e * e && fits(u, v)) {
            out.push([
              u,
              v,
              +(g(3) < FERNS.big),
              40000 + (i * 128 + j) * 400 + (a + n) * 20 + b + n,
              1,
            ]);
          }
        }
      }
    }
  }
  // The thickets' undergrowth, ferns and banana plants between the trunks, thick to its edge.
  clumps.forEach(([x, z, cr, s]) => {
    disc(x, z, cr + FERNS.wall).forEach(([u0, v0], k) => {
      const h = (c: number) => hash(s, k, 151 + c);
      const [u, v] = [u0 + 1.4 * (h(0) - 0.5), v0 + 1.4 * (h(1) - 0.5)];
      if (
        h(3) > 0.08 &&
        !trees.some(([tx, tz]) => Math.hypot(tx - u, tz - v) < FERNS.trunk) &&
        open(u, v, keep, true) &&
        lanes(u, v, FERNS.high)
      ) {
        out.push([u, v, +(h(2) < 3 * FERNS.big), 9000000 + s * 128 + k, 0]);
      }
    });
  });
  return out;
};

/**
 * The marram dotted over the dune's sand (the user, 2026-12-21: the beaches' dunes as the look's
 * example): a tuft tried every `cell` m, shaken, `empty` of them left out, fewer up the dune past
 * `thin` and none in the grass (turfAt() over `grass`); `high` m tall.
 */
export const MARRAM = { cell: 2, empty: 0.35, thin: 135, grass: 0.4, high: 1.1 };
/** A tuft of marram: x, z and a seed. */
export type Marram = [x: number, z: number, s: number];
/**
 * Where a tuft of marram may grow, lower than a fern and drawn only: on the legs too, but out of a
 * gully's floor, the trench, a bunker and the command post, `keep`'s points and the rear's yard.
 */
const loose = (x: number, z: number, keep: readonly number[][]) =>
  x > FLORA.from &&
  x < FLORA.to &&
  z > 2 &&
  z < FRAME.wide - 2 &&
  !onRock(x, z, 0.4) &&
  !(x < GULLY.to + 4 && GULLIES.some(g => Math.abs(z - g) < GULLY.half + 1)) &&
  offTrench(x, z) > 2.5 &&
  BUNKERS.every(([bx, bz]) => Math.hypot(x - bx, z - bz) > 10) &&
  Math.hypot(x - POST[0], z - POST[1]) > CP.ring + 2 &&
  keep.every(([kx, kz]) => Math.hypot(x - kx, z - kz) > 2) &&
  !(x > FLORA.yard[0] && x < FLORA.yard[2] && z > FLORA.yard[1] && z < FLORA.yard[3]) &&
  HEADLANDS.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + 0.5);
/** The marram where loose() allows it, out of the ferns' clumps (`ferns`) and the grass. */
export const marramOf = (keep: readonly number[][], ferns: readonly Fern[]): Marram[] => {
  const out: Marram[] = [];
  const { cell, empty, thin, grass } = MARRAM;
  for (let i = 0; i * cell < FLORA.to - FLORA.from; i++) {
    for (let j = 0; j * cell < FRAME.wide; j++) {
      const h = (k: number) => hash(i * 64 + j, k, 171);
      const [x, z] = [FLORA.from + (i + h(1)) * cell, (j + h(2)) * cell];
      const left = empty + (1 - empty) * sm((x - thin) / 30);
      if (
        h(0) >= left &&
        turfAt(x, z) < grass &&
        loose(x, z, keep) &&
        !ferns.some(([u, v]) => Math.abs(u - x) < 1.2 && Math.abs(v - z) < 1.2)
      ) {
        out.push([x, z, 70000 + i * 64 + j]);
      }
    }
  }
  return out;
};

/** What a body meets of a thicket's palm: its trunk, a ghost box from a metre under the ground to TREES.solid over it. */
export const trunkBox = ([x, z, , , r]: Tree): Brush => {
  const g = gy(x, z);
  return ghost(box(x - r, g - 1, z - r, x + r, g + TREES.solid, z + r, WOOD));
};
