// The landing's cliffs (the user, 2026-12-22): the rock's walls and ledges as one skin over the boxes
// of shared/beachhead/climb.ts, from the same facets (shared/beachhead/cliff.ts): broad faces, their
// corners leaning, so that the drawn rock and the solid one are the same (solid.test.ts), and the
// climbs' columns. Its beds, its cracks and its sandstone are in rock/ (the user, 2027-01-01: "avoid
// angular, square or untextured rocks").
import {
  BAY,
  BENDS,
  face,
  facetAt,
  HORN_X,
  hornBack,
  JOINTS,
  LIP_Y,
  topOf,
  WALLS,
} from '../../shared/beachhead/cliff';
import { CLIMBS, CREST, ENDS, rowAt, type Row } from '../../shared/beachhead/climb';
import { FRAME } from '../../shared/beachhead/frame';
import { surface } from '../../shared/beachhead/ground';
import { clamp } from '../../shared/maths/clamp';
import { noise } from '../../shared/maths/noise';
import type { Vec3 } from '../mesh';
import { skin } from '../shape/sweep';
import { lerp } from '../shape/vec';
import { bedRows, cracksIn, relief, stony, trim } from './rock/beds';
import { column } from './rock/column';
import { CRACKS, EDGE } from './rock/data';
import { thinned } from './rock/thin';

/** Metres the drawn rock stands out of its boxes' faces and in from them at most. */
const ROUGH = { out: 0.1, in: 0.34 };
/** How far past the beach's ends it is drawn, and the most metres between two of its profiles in play and past them. */
const PAST = 22;
const THIN = { bay: 0.11, shoulder: 0.2, out: 0.3, side: 0.05 };
const STEP = { bay: 1.05, shoulder: 1.5, out: 4 };
/** Metres the drawn rock may leave its own relief where a profile or a joint's cut is left out: by the climbs, on the shoulders between them, past the beach's ends, on a joint's side. */
/** A joint's bare side: its cuts from edge to edge, and metres it is worn in between them at most. */
const SIDE = { cuts: 2, in: 0.3 };
/** Metres a facet's corner leans along z from a wall's foot to its top, and a joint from the sand to the lip, either way. */
const LEAN = { facet: 1.3, joint: 0.2 };

/** Metres a crest's top is broken down at most. */
const CROWN = 0.3;

/** How far along z the joint at z is off it at height y: the rock's side leans. */
const tilt = (z: number, y: number): number =>
  LEAN.joint * Math.sign(noise(z / 3, 5.5, 207) - 0.5) * (2 * clamp((y - 5) / 24) - 1);

/** What the profiles of one strip of rock share: along z, the heights of their beds on each wall (rock/beds.ts bedRows()) and their cracks. */
interface Strata {
  rows: (z: number) => number[][];
  cracks: number[];
}
/** A cut through the cliffs at z: its points, and those of each wall's face, from and to (not with it). */
interface Profile {
  pts: Vec3[];
  faces: [number, number][];
}

/** The strata from z0 to z1 in one block. */
const strata = (z0: number, z1: number, cracks: number[]): Strata => {
  const zs = [z0 + 1e-3, (2 * z0 + z1) / 3, (z0 + 2 * z1) / 3, z1 - 1e-3];
  const walls = Array.from({ length: WALLS }, (_, k) => {
    const foot = k ? Math.min(...zs.map(z => topOf(z, k - 1))) - 0.6 : 2;
    return bedRows(foot, Math.max(...zs.map(z => topOf(z, k))) + 3, z0, z1);
  });
  return { rows: z => walls.map(w => w(z)), cracks };
};

/**
 * The cliffs' profile at z, from under their foot up to behind their lip; `end`: the block it is at the
 * end of, -1 the one before the joint at z, 1 the one after.
 */
const profile = (z: number, { rows, cracks }: Strata, end = 0): Profile => {
  const out: Vec3[] = [];
  const faces: Profile['faces'] = [];
  // At a joint the rock of its own block.
  const own = z + end * 1e-4;
  const r = rowAt(own);
  // Past the beach's ends the ground rises into the headlands, and the rock with it.
  const past = z < -ENDS || z > FRAME.wide + ENDS;
  const last = WALLS - 1;
  const back = past ? face(own, last) + 3.4 : Math.max(r.back, face(own, last) + 1);
  const lift = past ? Math.max(surface(back + 1, z) - LIP_Y - 0.6, 0) : 0;
  // How far from a joint: its lean goes over into the facets' own.
  const near = Math.min(...JOINTS.map(j => Math.abs(j - z)));
  const free = clamp(near / 1.5);
  let under = Math.min(surface(face(own, 0) - 0.8, z), surface(face(own, 0) - 2.5, z), 8) - 1.2;
  const crest = r.crest
    ? Math.max(hornBack(own) || HORN_X, face(own, last) + CREST.deep)
    : Math.min(Math.max(HORN_X, face(own, last) + 0.4), back - 0.1);
  // The relief jumps up right behind a chimney's face.
  const deep = face(own, 0) === face(own, last) ? 0.08 : ROUGH.in;
  const crack = cracks.some(c => Math.abs(c - z) < 1e-3) ? CRACKS.deep : 0;
  const beds = rows(own);
  for (let k = 0; k < WALLS; k++) {
    const top = (k === last && !r.crest ? r.deck : topOf(own, k)) + (lift * (k + 1)) / WALLS;
    const lean = free * LEAN.facet * (2 * facetAt(own, k, 211) - 1);
    const zAt = (y: number, t: number) => z + (end ? tilt(z, y) : lean * (t - 0.5));
    // The edge bitten back and down, none of it where there is no ledge.
    const bite = clamp(1.8 * noise(z / EDGE.bite, 3.7 * k, 225) - 0.45);
    const edge = top - 0.07 - EDGE.down * bite;
    const from = out.length;
    for (const row of [under, ...beds[k], edge]) {
      const y = Math.min(Math.max(row, under), edge);
      const t = (y - under) / (top - under);
      // Its corner leans along the rock's face, never further off the solid than ROUGH.
      const solid = face(near < 1.5 ? own : zAt(y, t), k);
      const broad = 0.3 * facetAt(own, k, 217 + Math.floor(3 * t));
      const x = face(own, k) + lerp(-ROUGH.out, deep, clamp(broad + 0.85 * relief(z, y) + crack));
      out.push([Math.min(Math.max(x, solid - ROUGH.out), solid + deep), y, zAt(y, t)]);
    }
    faces.push([from, out.length]);
    const x = face(own, k);
    const worn = (u: number) => 0.07 * (noise(u / 0.7, z / 0.7, 227 + k) - 0.5);
    const rim = x + 0.12 + EDGE.back * (0.35 * facetAt(own, k, 223) + 0.65 * bite);
    out.push([rim, top + 0.01 - 0.4 * EDGE.down * bite, zAt(top, 1)]);
    const next = k < last ? face(own, k + 1) : crest;
    for (const t of k < last ? [0.3, 0.7] : r.crest ? [0.35, 0.7] : [0.5]) {
      const u = rim + (next - rim) * t;
      // A horn's top is broken down in lumps, from a joint's straight side on.
      const broken = k === last && r.crest ? CROWN * free * noise(u / 0.9, z / 0.9, 229) : 0;
      out.push([u, top + 0.02 + (next - rim > 1 ? worn(u) : 0) - broken, zAt(top, 1 - t)]);
    }
    under = top + 0.01;
  }
  // The back of a crest, then the clifftop's edge.
  const deck = r.deck + lift;
  const zs = z + (end ? tilt(z, deck) : 0);
  const over = (r.crest ? topOf(own, last) : r.deck) + lift;
  out.push([crest, over + 0.01, zs]);
  for (const t of [0.12, 0.4, 0.46, 0.75, 0.97]) {
    // Worn as the faces are; straight at a joint, whose side ends there.
    const y = lerp(over, deck + 0.01, t);
    out.push([crest + 0.04 - (end || past ? 0 : 0.3 * relief(z + 5, y)), y, zs]);
  }
  out.push([crest + 0.04, deck + 0.01, zs]);
  out.push([Math.max(back, crest + 0.1), deck + 0.01, zs]);
  out.push([Math.max(back, crest + 0.1) + 0.5, Math.min(surface(back + 0.6, z), deck) - 0.4, zs]);
  return { pts: out, faces };
};

/** The x of a profile's face at height y, and of the rock's back there; nothing over its top. */
const spanAt = ({ pts, faces }: Profile, r: Row, y: number): [number, number] | undefined => {
  for (const [from, to] of faces) {
    for (let i = from; i < to - 1; i++) {
      const [[x0, y0], [x1, y1]] = [pts[i], pts[i + 1]];
      if (y <= y1) {
        const t = clamp((y - y0) / Math.max(y1 - y0, 1e-6));
        return [x0 + (x1 - x0) * t, y > r.deck + 0.02 ? r.crest || r.back : r.back];
      }
    }
  }
  return undefined;
};
/**
 * The rock's bare side at the joint at z, where the strip `a` (toward z 0) meets the unlike strip `b`: at each
 * height from the face of the one that stands out to the other's, or to its own back where the other has no rock.
 */
const side = (o: number[], z: number, pa: Profile, pb: Profile) => {
  const [a, b] = [rowAt(z - 0.01), rowAt(z + 0.01)];
  const all = [...pa.pts, ...pb.pts].map(v => v[1]).sort((u, v) => u - v);
  // No cut where both edges run on straight.
  const edges = all.map(y => [spanAt(pa, a, y), spanAt(pb, b, y)].flatMap(s => [s?.[0], s?.[1]]));
  const ys = [all[0]];
  for (let i = 1, from = 0; i < all.length; i++) {
    const n = i + 1;
    const on = (k: number) =>
      n < all.length &&
      Array.from({ length: n - from - 1 }, (_, j) => from + 1 + j).every(j => {
        const [p, q, r] = [edges[from][k], edges[n][k], edges[j][k]];
        const t = (all[j] - all[from]) / (all[n] - all[from] || 1);
        return p === undefined || q === undefined || r === undefined
          ? p === q && q === r
          : Math.abs(r - lerp(p, q, t)) < THIN.side;
      });
    if (![0, 1, 2, 3].every(on)) {
      ys.push(all[i]);
      from = i;
    }
  }
  const quad = (x0: number[], x1: number[], y0: number, y1: number, way: number) => {
    const n: Vec3 = [0, 0, way];
    // Worn in between its two edges, which meet the faces.
    const at = (t: number, j: number): number[] => {
      const [x, y] = [lerp(x0[j], x1[j], t), j ? y1 : y0];
      const free = clamp(1.4 * Math.min(x - x0[j], x1[j] - x)) * SIDE.in;
      return [x, y, z + tilt(z, y) - way * free * relief(z + x, y), ...n, 0, 0, 0, 0];
    };
    for (let i = 0; i < SIDE.cuts; i++) {
      const [t, u] = [i / SIDE.cuts, (i + 1) / SIDE.cuts];
      const [p, q, r, s] = [at(t, 0), at(u, 0), at(u, 1), at(t, 1)];
      // Anticlockwise seen from the side it faces.
      o.push(...(way > 0 ? [p, q, r, p, r, s] : [p, r, q, p, s, r]).flat());
    }
  };
  for (let i = 1; i < ys.length; i++) {
    const [y0, y1] = [ys[i - 1] + 1e-4, ys[i] - 1e-4];
    if (y1 - y0 < 1e-3) {
      continue;
    }
    const [a0, a1, b0, b1] = [
      spanAt(pa, a, y0),
      spanAt(pa, a, y1),
      spanAt(pb, b, y0),
      spanAt(pb, b, y1),
    ];
    if (a0 && a1 && b0 && b1) {
      quad(
        [Math.min(a0[0], b0[0]), Math.min(a1[0], b1[0])],
        [Math.max(a0[0], b0[0]), Math.max(a1[0], b1[0])],
        y0,
        y1,
        a0[0] + a1[0] < b0[0] + b1[0] ? 1 : -1,
      );
      if (Math.abs(a0[1] - b0[1]) > 0.05 && y0 > LIP_Y + 0.4) {
        quad(
          [Math.min(a0[1], b0[1]), Math.min(a1[1], b1[1])],
          [Math.max(a0[1], b0[1]), Math.max(a1[1], b1[1])],
          y0,
          y1,
          a0[1] > b0[1] ? 1 : -1,
        );
      }
    } else if (a0 && a1) {
      quad([a0[0], a1[0]], [a0[1], a1[1]], y0, y1, 1);
    } else if (b0 && b1) {
      quad([b0[0], b1[0]], [b0[1], b1[1]], y0, y1, -1);
    }
  }
};

/** The stations along z between two stops: closer in a bay, where a climber's eye is, and round each crack. */
const between = (z0: number, z1: number, cracks: number[]): number[] => {
  const out = z0 < -ENDS || z1 > FRAME.wide + ENDS;
  const bay = CLIMBS.some(c => c.columns.some(k => z1 > k.z0 - 3 && z0 < k.z1 + 3));
  const n = Math.ceil((z1 - z0) / (out ? STEP.out : bay ? STEP.bay : STEP.shoulder));
  const even = Array.from({ length: n - 1 }, (_, j) => z0 + ((z1 - z0) * (j + 1)) / n);
  const own = cracks.filter(c => c > z0 + CRACKS.half && c < z1 - CRACKS.half);
  return [
    ...even.filter(z => own.every(c => Math.abs(c - z) > 1.5 * CRACKS.half)),
    ...own.flatMap(c => [c - CRACKS.half, c, c + CRACKS.half]),
  ].sort((a, b) => a - b);
};

/** The cliffs and the climbs' columns. */
export const cliffs = (): number[] => {
  const o: number[] = [];
  const ends = [-PAST, ...JOINTS, FRAME.wide + PAST];
  let before: Profile | undefined;
  for (let i = 1; i < ends.length; i++) {
    const [z0, z1] = [ends[i - 1], ends[i]];
    const s = strata(z0, z1, cracksIn(z0, z1, 1));
    const stops = [z0, ...BENDS.filter(z => z > z0 && z < z1), z1];
    const zs = stops.slice(1).flatMap((z, j) => [...between(stops[j], z, s.cracks), z]);
    const first = profile(z0, s, i > 1 ? 1 : 0);
    const rings = [first, ...zs.slice(0, -1).map(z => profile(z, s))];
    const end = profile(z1, s, i < ends.length - 1 ? -1 : 0);
    skin(
      o,
      thinned(
        [...rings, end].map(r => r.pts),
        z0 < -ENDS || z1 > FRAME.wide + ENDS
          ? THIN.out
          : CLIMBS.some(c => c.columns.some(k => k.z0 > z0 && k.z1 < z1))
            ? THIN.bay
            : THIN.shoulder,
        2,
      ),
      () => [0, 0, 0, 0],
      false,
    );
    if (before) {
      side(o, z0, before, first);
    }
    before = end;
  }
  trim(o, 0);
  stony(o, 0);
  CLIMBS.forEach((c, i) =>
    c.columns.forEach((k, j) => {
      const foot = k.wall ? BAY.tops[i][k.wall - 1] : surface(k.x0, (k.z0 + k.z1) / 2);
      column(o, k, foot, 10 * i + j);
    }),
  );
  return o;
};
