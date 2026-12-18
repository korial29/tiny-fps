// The terraces of a generated Seraphfall (the user, 2026-12-18: more platforms at different
// heights, the parkour kept): beside a lane's own stone, a shelf of cooled lava jumped onto from
// it and a pillar of the same rock pulled up onto from the shelf (data.ts TERRACE), off the lanes'
// way and every other piece. Each comes with its climb, a leap onto each tier in turn from the
// stone, flown with the real physics by the tests and linked by the bots' mesh (WorldDef.jumps).
// Red's half, mirrored by the caller. No DOM, no Node API.
import { go, leap, type Leg } from '../../routes/legs';
import { piece } from '../../seraph/boxes';
import type { Piece } from '../../seraph/constants';
import { FRAME } from '../../seraph/frame';
import type { Draw } from '../random';
import { TERRACE } from './data';
import type { Lane, Stone, Vec3 } from './types';

type Box = { min: number[]; max: number[] };

/** Whether two boxes' footprints come within `gap` of each other. */
const near = (a: Box, b: Box, gap: number) =>
  a.min[0] < b.max[0] + gap &&
  b.min[0] < a.max[0] + gap &&
  a.min[2] < b.max[2] + gap &&
  b.min[2] < a.max[2] + gap;

/** A terrace: its shelf and its pillar, and its climb from the stone. */
export interface Terrace {
  shelf: Piece;
  pillar: Piece;
  climb: { from: Vec3; legs: Leg[] };
}

/** A span [lo, hi] from `at` reaching `w` the way `way`. */
const reach = (at: number, way: number, w: number) => [
  Math.min(at, at + way * w),
  Math.max(at, at + way * w),
];

/**
 * A terrace beside `s` drawn from `d`, kept off `keep`; none when it does not fit. Laid along the
 * stone (the pillar beside the shelf along z, its face along the stone's flank) where the stone is
 * long enough, else out from it (the pillar past the shelf across x).
 */
const terraceOf = (d: Draw, s: Stone, keep: Box[]): Terrace | undefined => {
  const T = TERRACE;
  const side = d.chance(0.5) ? 1 : -1;
  const [shelfLong, pillarLong] = [d.step(T.shelf, 0.25), d.step(T.pillar, 0.25)];
  const out = d.step(T.out, 0.25);
  const narrow = out - d.step(T.inset, 0.25);
  const low = s.y + d.step(T.low, 0.05);
  const high = low + d.step(T.rise, 0.05);
  const face = s.x + side * s.half;
  // Down to the stone's underside: their flanks stand along its own.
  const foot = s.y - 1;
  const long = s.z[1] - s.z[0] - 2 * T.end;
  const along = long >= shelfLong + pillarLong && d.chance(T.along);
  if (!along && long < shelfLong) {
    return undefined;
  }
  let sx: number[], px: number[], shelfZ: number[], pillarZ: number[];
  let legs: Leg[];
  const sz0 =
    s.z[0] + T.end + d.step([0, long - (along ? shelfLong + pillarLong : shelfLong)], 0.25);
  if (along) {
    // The pillar toward the centre line or toward the perch.
    const first = d.chance(0.5);
    [shelfZ, pillarZ] = first
      ? [reach(sz0 + pillarLong, 1, shelfLong), reach(sz0, 1, pillarLong)]
      : [reach(sz0, 1, shelfLong), reach(sz0 + shelfLong, 1, pillarLong)];
    [sx, px] = [reach(face, side, out), reach(face, side, narrow)];
    // From the stone's line across onto the shelf's end away from the pillar, then along it onto
    // the pillar's middle: a run straight at its face.
    const way = first ? -1 : 1;
    const [pillarFace, back] = first ? [shelfZ[0], shelfZ[1]] : [shelfZ[1], shelfZ[0]];
    const sz = back + way * T.onto;
    const px0 = (px[0] + px[1]) / 2;
    legs = [
      leap([face - side * T.off, sz], [px0, sz], low, { land: true }),
      // Its way across stopped on the shelf first: a jump at the pillar's face with a run sideways
      // would run along that face instead of catching its ledge.
      go(px0, sz, low, false),
      leap([px0, pillarFace - way * T.off], [px0, (pillarZ[0] + pillarZ[1]) / 2], high, {
        land: true,
      }),
    ];
  } else {
    // The pillar shorter than the shelf along z, in its middle, past it across x.
    shelfZ = reach(sz0, 1, shelfLong);
    const cut = Math.min(pillarLong, shelfLong - 0.5);
    pillarZ = reach(sz0 + (shelfLong - cut) / 2, 1, cut);
    sx = reach(face, side, out);
    px = reach(face + side * out, side, narrow);
    const sz = (shelfZ[0] + shelfZ[1]) / 2;
    legs = [
      leap([face - side * T.off, sz], [face + side * T.onto, sz], low, { land: true }),
      leap([face + side * (out - T.off), sz], [(px[0] + px[1]) / 2, sz], high, { land: true }),
    ];
  }
  const shelf = piece('terrace', sx[0], foot, shelfZ[0], sx[1], low, shelfZ[1], 'z');
  const pillar = piece('terrace', px[0], foot, pillarZ[0], px[1], high, pillarZ[1], 'z');
  const all: Box = {
    min: [Math.min(sx[0], px[0]), foot, Math.min(shelfZ[0], pillarZ[0])],
    max: [Math.max(sx[1], px[1]), high, Math.max(shelfZ[1], pillarZ[1])],
  };
  if (
    all.min[0] < T.edge ||
    all.max[0] > FRAME.wide - T.edge ||
    keep.some(k => near(all, k, T.clear))
  ) {
    return undefined;
  }
  const l0 = legs[0];
  return { shelf, pillar, climb: { from: [s.x, s.y, l0.k === 'leap' ? l0.at[1] : s.z[0]], legs } };
};

/** Whether a stone may take a terrace: its gaps either side none a wall-run's. */
const free = (l: Lane, i: number) => l.gaps[i - 1]?.kind !== 'run' && l.gaps[i]?.kind !== 'run';

/**
 * Red's terraces for the lanes `lanes`, kept off `keep` (every piece of red's half and the bodies'
 * boxes): one beside a lane's own stone at TERRACE.chance, then one beside each other stone that
 * fits until the half has TERRACE.floor.
 */
export const terracesOf = (d: Draw, lanes: Lane[], keep: Box[]): Terrace[] => {
  const spots = lanes.flatMap(l =>
    l.stones.slice(1, -1).flatMap((s, k) => (free(l, k + 1) ? [{ s, l }] : [])),
  );
  // A lane's way over the void, its gaps' air: no other lane's terrace stands in it.
  const ways = new Map(
    lanes.map(l => [
      l,
      {
        min: [Math.min(...l.stones.map(s => s.x - s.half)) - TERRACE.way, 0, l.stones.at(-1)!.z[0]],
        max: [Math.max(...l.stones.map(s => s.x + s.half)) + TERRACE.way, 0, l.stones[0].z[1]],
      },
    ]),
  );
  const out: Terrace[] = [];
  const taken = new Set<Stone>();
  for (const pass of [false, true]) {
    for (const { s, l } of d.shuffle(spots)) {
      if (
        taken.has(s) ||
        out.length >= TERRACE.most ||
        (pass ? out.length >= TERRACE.floor : !d.chance(TERRACE.chance))
      ) {
        continue;
      }
      // The stone's own box is the terrace's to touch: kept off the rest.
      const others = keep.filter(
        k =>
          !(
            Math.abs(k.max[1] - s.y) < 1e-9 &&
            Math.abs(k.min[2] - s.z[0]) < 1e-9 &&
            Math.abs(k.max[2] - s.z[1]) < 1e-9
          ),
      );
      const kept = [
        ...others,
        ...lanes.filter(o => o !== l).map(o => ways.get(o)!),
        ...out.flatMap(o => [o.shelf, o.pillar]),
      ];
      for (let t = 0; t < TERRACE.tries && !taken.has(s); t++) {
        const terrace = terraceOf(d, s, kept);
        if (terrace) {
          out.push(terrace);
          taken.add(s);
        }
      }
    }
  }
  return out;
};
