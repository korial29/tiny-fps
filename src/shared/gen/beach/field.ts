// The field of a generated Landfall, red's half (the user, 2026-12-16): the bots' lanes from the
// camp to the centre line, then what stands on the sand clear of them (clusters of boulders, the
// debris the crash strewed, clumps of palms) and the islets in the lagoon, each drawn for the seed
// and kept apart. Blue's is the mirror (index.ts). No DOM, no Node API.
import { box, part, type Part } from '../../beach/boxes';
import { FLAKS, ROCKETS } from '../../beach/camp';
import { MID, METAL, ORANGE, STEEL, WOOD, YELLOW, ZED } from '../../beach/constants';
import { CELL, NODE } from '../../beach/ground';
import type { Draw, Range } from '../random';
import {
  CENTRE_CRATE,
  CLUMPS,
  CLUMP_SPREAD,
  CLUMP_X,
  CLUSTERS,
  CLUSTER_SPREAD,
  DEBRIS,
  DRY,
  ENGINE,
  HEAP,
  MID_COVER,
  REEF,
  SETS,
  SET_SLOTS,
  WEATHERED,
  WING,
  FIELD,
  IN_CLUMP,
  IN_CLUSTER,
  ISLETS,
  ISLE_FOOT,
  ISLE_HIGH,
  ISLE_KEEP,
  ISLE_LOW,
  ISLE_R,
  ISLE_TALL,
  ISLE_X,
  ISLE_Z,
  KINDS,
  LANE_CLEAR,
  PIECE_GAP,
  RACK_KEEP,
  TURN_SLOPE,
  ROCK_H,
  CAMP_FRONT,
  ROCK_R,
  ROCK_REACH,
  SMOKING,
  SPIT,
  START,
  TRAIL,
  TRAIL_OFF,
  TURN_FAR,
  TURN_NEAR,
  WADE,
} from './data';
import type { Field, P2, Rock, SetPiece } from './types';

type Ground = (x: number, z: number) => number;
/** What a feature keeps clear, x0, z0, x1, z1: a rectangle, or a circle's square. */
export type Quad = [number, number, number, number];

/** The highest and the lowest ground under a rectangle (beach/boxes.ts under() on `gy`). */
const under = (gy: Ground, x0: number, z0: number, x1: number, z1: number): [number, number] => {
  const l = [0, 0.25, 0.5, 0.75, 1].flatMap(u =>
    [0, 0.25, 0.5, 0.75, 1].map(v => gy(x0 + (x1 - x0) * u, z0 + (z1 - z0) * v)),
  );
  return [Math.max(...l), Math.min(...l)];
};
/** A piece lying on the sand `gy` (beach/boxes.ts lay()): its top `h` over the highest ground under it, to 1/32 m. */
export const layOn = (
  gy: Ground,
  kind: string,
  [x0, z0, x1, z1]: Quad,
  h: number,
  tex: number,
  tint?: [number, number, number],
): Part => {
  const [hi, lo] = under(gy, x0, z0, x1, z1);
  return part(kind, box(x0, lo - 0.5, z0, x1, Math.round((hi + h) * 32) / 32, z1, tex, tint));
};

/** Metres from (x, z) to a rectangle: 0 inside. */
const toQuad = (x: number, z: number, [x0, z0, x1, z1]: Quad): number =>
  Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0));
/** Metres from a rectangle to the segment a to b, on points every half metre along it. */
export const quadToSegment = (q: Quad, a: P2, b: P2): number => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
  let m = Infinity;
  for (let k = 0; k <= n; k++) {
    m = Math.min(m, toQuad(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, q));
  }
  return m;
};
/** A point of the unit circle from a draw, by its rational parameter: no Math.cos, the same on every engine. */
const turn = (d: Draw): P2 => {
  const t = 2 * d.next() - 1;
  const s = d.chance(0.5) ? 1 : -1;
  return [(1 - t * t) / (1 + t * t), (s * 2 * t) / (1 + t * t)];
};
const twin = ([x0, z0, x1, z1]: Quad): Quad => [x0, ZED - z1, x1, ZED - z0];
/** The racks on the field's sand, red's (x, z). */
const RACKS = [FLAKS, ROCKETS].map(([x, , z]) => [x, z]);
const apart = (a: Quad, b: Quad, gap: number) =>
  a[0] - gap >= b[2] || b[0] - gap >= a[2] || a[1] - gap >= b[3] || b[1] - gap >= a[3];

/** The lanes, west to east, each drawn until its turns are dry and its runs no deeper than a wade; none when one never is. */
const lanes = (d: Draw, gy: Ground, ranges: Range[], from: P2[]): P2[][] | undefined => {
  const out: P2[][] = [];
  for (const range of ranges) {
    let lane: P2[] | undefined;
    for (let k = 0; k < 24 && !lane; k++) {
      // The turns on the lattice's nodes: the ground there is the node's, and its twin's the same.
      const node = (r: Range, base: number) => base + CELL * Math.round((d.step(r) - base) / CELL);
      const l: P2[] = [
        ...from,
        [node(range, 0), node(TURN_NEAR, NODE)],
        [node(range, 0), node(TURN_FAR, NODE)],
        [d.step(range), MID],
      ];
      const turns = l.slice(-3);
      // The turns on dry sand, where the packs lie; the runs between may wade an inlet.
      // The point on the line not on a crest of the mirrored sand: a runner stops within a metre of
      // it, within 20 cm of its height (test/routes.ts).
      const [cx, cz] = l[l.length - 1];
      let dry =
        l.slice(1).every(([x, z]) => gy(x, z) > DRY) &&
        turns.every(([x, z]) =>
          RACKS.every(([rx, rz]) => Math.hypot(x - rx, z - rz) >= RACK_KEEP.pack),
        ) &&
        // Nor the turns on a steep dune's side along the lane (2026-12-18: a runner stopped 0.4 m
        // short of one stood 0.21 m under it).
        turns
          .slice(0, 2)
          .every(([x, z]) => Math.abs(gy(x, z + 1) - gy(x, z - 1)) < 2 * TURN_SLOPE) &&
        Math.abs(gy(cx, cz) - gy(cx, cz - 1)) < 0.12;
      for (let i = 1; i < l.length && dry; i++) {
        const n = Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
        for (let s = 0; s <= n && dry; s++) {
          const t = s / n;
          dry =
            gy(
              l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t,
              l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t,
            ) > WADE;
        }
      }
      lane = dry ? l : undefined;
    }
    if (!lane) {
      return undefined;
    }
    out.push(lane);
  }
  return out;
};

/**
 * A field drawn on the ground `gy`, clear of the lanes and of `extra` routes (a forest seed's), its
 * lanes from `from` (a forest seed's flag and its home's path, else the camp's front); none when
 * its lanes find no dry way.
 */
export const field = (
  d: Draw,
  gy: Ground,
  extra: P2[][] = [],
  from: P2[] = [START as P2],
): Field | undefined => {
  const slot = d.pick(SET_SLOTS);
  const ways = lanes(d, gy, slot.lanes, from);
  if (!ways) {
    return undefined;
  }
  const segments = [...ways, ...extra].flatMap(l => l.slice(1).map((p, i): [P2, P2] => [l[i], p]));
  /** Whether a rectangle, and its twin across the centre line, keep `clear` off every lane. */
  const offLanes = (q: Quad, clear = LANE_CLEAR) =>
    segments.every(
      ([a, b]) => quadToSegment(q, a, b) >= clear && quadToSegment(twin(q), a, b) >= clear,
    );
  // The racks' ground taken first: nothing of the field's stands in their circles.
  const k = RACK_KEEP.piece;
  const taken: Quad[] = RACKS.map(([x, z]): Quad => [x - k, z - k, x + k, z + k]);
  const free = (q: Quad, gap: number) =>
    taken.every(t => apart(q, t, gap) && apart(twin(q), t, gap));
  const inField = (x: number, z: number) =>
    x >= FIELD.x[0] && x <= FIELD.x[1] && z >= FIELD.z[0] && z <= FIELD.z[1];

  // The set piece along the centre line, between the slot's lanes; what it covers taken first.
  const set = setPiece(d, gy, d.step(slot.at, 0.25));
  if (!set.quads.every(q => offLanes(q))) {
    return undefined;
  }
  taken.push(...set.quads);

  // Cover at mid distance from the camp: a boulder or a container, else the field is redrawn.
  const cover = midCover(d, gy, offLanes, free);
  if (!cover) {
    return undefined;
  }
  taken.push(cover.quad);

  // The boulders, in clusters: a big one and smaller ones against it.
  const rocks: Rock[] = [...cover.rocks];
  const clusters = d.int(CLUSTERS);
  for (let c = 0; c < clusters; c++) {
    const n = d.int(IN_CLUSTER);
    const mine: Quad[] = [];
    // Its big rock where it finds room, eight places tried; the smaller ones round it.
    let [cx, cz] = [0, 0];
    for (let t = 0, k = 0; k < n && t < 8 + n; t++) {
      const big = k === 0;
      if (big) {
        [cx, cz] = [d.step(FIELD.x), d.step(FIELD.z)];
      }
      const R = big
        ? d.step(ROCK_R, 0.1)
        : d.step([ROCK_R[0], ROCK_R[0] + 0.6 * (ROCK_R[1] - ROCK_R[0])], 0.1);
      const H = d.step([ROCK_H[0], big ? ROCK_H[1] : 0.7 * ROCK_H[1]], 0.1);
      const [ux, uz] = turn(d);
      const far = big ? 0 : CLUSTER_SPREAD * (0.6 + 0.5 * d.next());
      const [x, z] = [cx + far * ux, cz + far * uz];
      const r = ROCK_REACH * R;
      const q: Quad = [x - r, z - r, x + r, z + r];
      // A boulder's flank short of the camp's front too, not its middle only.
      if (inField(x, z) && z + R < CAMP_FRONT && offLanes(q) && free(q, PIECE_GAP)) {
        rocks.push([Math.round(x * 4) / 4, Math.round(z * 4) / 4, R, H, d.int([1, 4000])]);
        mine.push(q);
        k++;
      } else if (!big) {
        // A small one that finds no room is given up.
        k++;
      }
    }
    // A cluster's rocks may touch one another, not another cluster's.
    taken.push(...mine);
  }

  // A spit of rocks from the lagoon up onto the sand, smaller and smaller inland, broken where a lane goes through.
  if (d.chance(SPIT.chance)) {
    const [x0, z0] = [d.step(SPIT.x0), d.step(FIELD.z)];
    const [x1, z1] = [
      d.step(SPIT.x1),
      Math.min(Math.max(z0 + d.step(SPIT.skew), FIELD.z[0]), FIELD.z[1]),
    ];
    const n = d.int(SPIT.rocks);
    const mine: Quad[] = [];
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1);
      const R = d.step(
        [SPIT.r[1] - (SPIT.r[1] - SPIT.r[0]) * u - 0.4, SPIT.r[1] - (SPIT.r[1] - SPIT.r[0]) * u],
        0.1,
      );
      const [x, z] = [
        x0 + (x1 - x0) * u + d.step([-1, 1]),
        z0 + (z1 - z0) * u + d.step([-1.5, 1.5]),
      ];
      const r = ROCK_REACH * R;
      const q: Quad = [x - r, z - r, x + r, z + r];
      if (z - r > MID + 0.5 && offLanes(q) && free(q, PIECE_GAP)) {
        rocks.push([x, z, R, d.step([0.8 * R, 1.3 * R], 0.1), d.int([1, 4000])]);
        mine.push(q);
      }
    }
    taken.push(...mine);
  }

  // The debris, each laid on the sand along x or along z.
  const weights = KINDS.reduce((t, k) => t + k.weight, 0);
  const pieces: Part[] = [...cover.pieces];
  const smokes: number[][] = [];
  const count = d.int(DEBRIS);
  // Strewn along the crash's trail, from the sea up the beach, or scattered by the tides.
  const trail = d.chance(TRAIL)
    ? [d.step([24, 40]), d.step(FIELD.z), d.step([60, 86]), d.step(FIELD.z)]
    : undefined;
  for (let p = 0, tries = 0; p < count && tries < 6 * count; tries++) {
    let w = d.next() * weights;
    const kind = KINDS.find(k => (w -= k.weight) < 0) ?? KINDS[0];
    const along = d.chance(0.5);
    const [sx, sz] = along ? [kind.l, kind.w] : [kind.w, kind.l];
    // On the trail, a few metres off its line; else anywhere on the field.
    const t = d.next();
    const [x, z] = trail
      ? [
          Math.round(trail[0] + (trail[2] - trail[0]) * t + TRAIL_OFF * (2 * d.next() - 1)),
          Math.max(
            Math.round(trail[1] + (trail[3] - trail[1]) * t + TRAIL_OFF * (2 * d.next() - 1)),
            MID + 0.5 + sz / 2,
          ),
        ]
      : [d.step(FIELD.x), d.step([Math.max(FIELD.z[0], MID + 0.5 + sz / 2), FIELD.z[1]])];
    const q: Quad = [x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2];
    if (!offLanes(q) || !free(q, PIECE_GAP)) {
      continue;
    }
    const h = d.step(kind.h, 0.05);
    const [tex, tint] =
      kind.kind === 'container'
        ? [METAL, ORANGE]
        : kind.kind === 'gear'
          ? [STEEL, YELLOW]
          : kind.kind === 'crate'
            ? [WOOD, undefined]
            : [METAL, WEATHERED];
    const made = layOn(gy, kind.kind, q, h, tex, tint);
    pieces.push(made);
    taken.push(q);
    p++;
    if ((kind.kind === 'container' || kind.kind === 'gear') && d.chance(SMOKING)) {
      smokes.push([x, made.brush.max[1], z]);
    }
  }

  // The centre line's container, across it.
  const centre: Part[] = [];
  if (d.chance(CENTRE_CRATE)) {
    for (let k = 0; k < 8; k++) {
      const x = d.step(FIELD.x);
      const q: Quad = [x - 1.3, MID - 3, x + 1.3, MID + 3];
      if (offLanes(q) && free(q, PIECE_GAP)) {
        centre.push(layOn(gy, 'container', q, d.step([1.9, 2.6], 0.05), METAL, ORANGE));
        taken.push(q);
        break;
      }
    }
  }

  // The palms, in clumps on the upper beach.
  const palms: number[][] = [];
  const clumps = d.int(CLUMPS);
  for (let c = 0; c < clumps; c++) {
    const [cx, cz] = [d.step(CLUMP_X), d.step(FIELD.z)];
    const n = d.int(IN_CLUMP);
    const mine: Quad[] = [];
    for (let k = 0; k < n; k++) {
      const [ux, uz] = turn(d);
      const far = k ? CLUMP_SPREAD * (0.4 + 0.6 * d.next()) : 0;
      const [x, z] = [cx + far * ux, cz + far * uz];
      const q: Quad = [x - 0.6, z - 0.6, x + 0.6, z + 0.6];
      if (
        inField(x, z) &&
        z > MID + 1 &&
        offLanes(q) &&
        free(q, 1) &&
        mine.every(m => apart(q, m, 0.8))
      ) {
        palms.push([Math.round(x * 4) / 4, Math.round(z * 4) / 4, 0.22 + 0.1 * d.next()]);
        mine.push(q);
      }
    }
    taken.push(...mine);
  }

  // The islets in the lagoon, clear of one another, of the columns and of their twins.
  const isles: number[][] = [];
  const isleQuads: Quad[] = [];
  const n = d.int(ISLETS);
  for (let k = 0, tries = 0; k < n && tries < 8 * n; tries++) {
    const R = d.step(ISLE_R, 0.1);
    const r = 1.6 * R;
    const [x, z] = [d.step(ISLE_X), d.step(ISLE_Z)];
    const q: Quad = [x - r, z - r, x + r, z + r];
    if (
      x + r > ISLE_FOOT ||
      z - r < MID + 1 ||
      !apart(q, ISLE_KEEP as Quad, 1) ||
      !free(q, 1) ||
      !isleQuads.every(t => apart(q, t, 2))
    ) {
      continue;
    }
    const top = d.chance(ISLE_TALL) ? d.step(ISLE_HIGH, 1 / 32) : d.step(ISLE_LOW, 1 / 32);
    isles.push([x, z, R, top, d.int([400, 4000])]);
    isleQuads.push(q);
    k++;
  }

  return { lanes: ways, rocks, pieces, centre, palms, isles, smokes, set: set.piece };
};

/** The set piece drawn at x `cx` (data.ts SETS) and the rectangles it keeps, red's and across the line. */
const setPiece = (d: Draw, gy: Ground, cx: number): { piece: SetPiece; quads: Quad[] } => {
  const kind = d.pick(SETS);
  const piece: SetPiece = { kind, pieces: [], centre: [], rocks: [], smokes: [] };
  const quads: Quad[] = [];
  if (kind === 'engines') {
    const q: Quad = [
      cx - ENGINE.half,
      MID + ENGINE.from,
      cx + ENGINE.half,
      MID + ENGINE.from + ENGINE.long,
    ];
    const engine = layOn(gy, 'engine', q, ENGINE.top, METAL, ORANGE);
    piece.pieces.push(engine);
    piece.smokes.push([cx, engine.brush.max[1], q[1] + 1.5]);
    const h: Quad = [cx - HEAP.half, MID - HEAP.long, cx + HEAP.half, MID + HEAP.long];
    piece.centre.push(layOn(gy, 'heap', h, HEAP.h, METAL));
    quads.push(q, h);
  } else if (kind === 'wing') {
    const q: Quad = [cx - WING.half, MID - WING.long, cx + WING.half, MID + WING.long];
    const plate = layOn(gy, 'panel', q, WING.h, METAL, WEATHERED);
    piece.centre.push(plate);
    // A slab of skin standing on it each side of the line, across it: cover from the camps.
    const top = plate.brush.max[1];
    const z = MID + WING.slabZ;
    piece.pieces.push(
      layOn(
        () => top,
        'panel',
        [cx - WING.slab, z - 0.25, cx + WING.slab, z + 0.25],
        WING.slabH,
        METAL,
        WEATHERED,
      ),
    );
    quads.push(q);
  } else {
    // Boulders from the line outward, smaller and smaller, the first against its twin.
    for (let k = 0; k < REEF.rocks; k++) {
      const u = k / (REEF.rocks - 1);
      const R = Math.round((REEF.r[0] + (REEF.r[1] - REEF.r[0]) * u) * 10) / 10;
      const x = Math.round((cx + d.step([-REEF.wander, REEF.wander], 0.25)) * 4) / 4;
      const z = MID + 0.8 * REEF.r[0] + REEF.step * k;
      piece.rocks.push([x, z, R, d.step(REEF.h, 0.1), d.int([1, 4000])]);
      const r = 1.25 * R;
      quads.push([x - r, z - r, x + r, z + r]);
    }
  }
  return { piece, quads };
};

/** The cover at mid distance from the camp (data.ts MID_COVER): a boulder or a container along z, sixteen places tried. */
const midCover = (
  d: Draw,
  gy: Ground,
  offLanes: (q: Quad) => boolean,
  free: (q: Quad, gap: number) => boolean,
): { quad: Quad; rocks: Rock[]; pieces: Part[] } | undefined => {
  const rock = d.chance(0.5);
  for (let k = 0; k < 16; k++) {
    const [x, z] = [d.step(MID_COVER.x), d.step(MID_COVER.z)];
    if (rock) {
      const R = d.step(MID_COVER.r, 0.1);
      const r = 1.25 * R;
      const q: Quad = [x - r, z - r, x + r, z + r];
      if (offLanes(q) && free(q, PIECE_GAP)) {
        return {
          quad: q,
          rocks: [
            [
              Math.round(x * 4) / 4,
              Math.round(z * 4) / 4,
              R,
              d.step(MID_COVER.h, 0.1),
              d.int([1, 4000]),
            ],
          ],
          pieces: [],
        };
      }
    } else {
      const [sx, sz] = [2.6, 7.5];
      const q: Quad = [x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2];
      if (offLanes(q) && free(q, PIECE_GAP)) {
        return {
          quad: q,
          rocks: [],
          pieces: [layOn(gy, 'container', q, d.step([2.4, 2.9], 0.05), METAL, ORANGE)],
        };
      }
    }
  }
  return undefined;
};

/** A field's score (data.ts FEATURE_FLOOR): each rock's radius times height, each piece's footprint over 4 m² times its height. */
export const fullness = (f: Field): number =>
  f.rocks.reduce((t, [, , R, H]) => t + R * H, 0) +
  [...f.pieces, ...f.centre].reduce(
    (t, { brush: { min, max } }) =>
      t + (((max[0] - min[0]) * (max[2] - min[2])) / 4) * Math.min(max[1] - min[1], 3),
    0,
  );
