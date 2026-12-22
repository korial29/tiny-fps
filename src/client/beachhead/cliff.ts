// The landing's cliffs (the user, 2026-12-22): the rock's walls and ledges as one skin over the boxes
// of shared/beachhead/climb.ts, from the same facets (shared/beachhead/cliff.ts): broad faces, their
// corners leaning, so that the drawn rock and the solid one are the same (solid.test.ts), and the
// climbs' columns, each a rough block with a rounded top over its box. Landfall's granite (TEX.ROCK,
// granite.ts).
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
import { CLIMBS, CREST, ENDS, rowAt, type Column, type Row } from '../../shared/beachhead/climb';
import { FRAME } from '../../shared/beachhead/frame';
import { surface } from '../../shared/beachhead/ground';
import { noise } from '../../shared/maths/noise';
import { TEX } from '../../shared/types';
import { facet } from '../jungle/rocks';
import type { Vec3 } from '../mesh';
import { pow } from '../shape/vec';
import { skin, type Paint } from '../shape/sweep';

/** Metres the drawn rock stands out of its boxes' faces and in from them at most. */
const ROUGH = { out: 0.1, in: 0.34 };
/** How far past the beach's ends it is drawn, and the most metres between two of its profiles in play and past them. */
const [PAST, STEP, STEP_OUT] = [22, 1.6, 3];
/** Metres a facet's corner leans along z from a wall's foot to its top, and a joint from the sand to the lip, either way. */
const LEAN = { facet: 1.3, joint: 0.2 };
/** How many times the normals are turned to their faces' (jungle/rocks.ts facet()). */
const FLAT = 4;
/** A wall's points up its face, shares of its height, and how far each wanders. */
const UP = [0, 0.3, 0.66, 0.95];
const WANDER = [0, 0.13, 0.13, 0];

/** Granite, its texture along the face a vertex turns to, darker toward the cliffs' foot and in their hollows. */
const granite =
  (light: number): Paint =>
  (p, n) => {
    const [ax, ay, az] = n.map(Math.abs);
    const [u, v] = ay > Math.max(ax, az) ? [p[0], p[2]] : ax > az ? [p[2], p[1]] : [p[0], p[1]];
    const deep = 0.8 + 0.2 * Math.min(Math.max((p[1] - 4) / 10, 0), 1);
    return [u, v, TEX.ROCK, light * deep * (0.86 + 0.2 * noise(p[2] / 5, p[1] / 3, 187))];
  };

/** A texture's share across a tile of TEX.TILE from edge to edge of its bare middle, folded back and forth every `m` m: no joint shows. */
const fold = (v: number, m: number) => 0.09 + 0.36 * Math.abs(((((v / m) % 2) + 2) % 2) - 1);
/**
 * The climbs' columns: plain stone in the cliffs' beige, the bare middle of a tile of TEX.TILE (not the
 * cliffs' granite, whose 6 cm crystals looked like pebbles on a block this near the eye, nor bare grey
 * stone, artificial on the beige cliff: the user, 2026-12-22), paler on their worn tops: the climbs read from the beach.
 */
const worn: Paint = ([x, y, z], n) => {
  const up = clamp((n[1] - 0.3) / 0.5, 0, 1);
  // Rain's streaks down its sides, a damp foot of a ledge, a mottle.
  const streak = 1 - 0.3 * (1 - up) * clamp(3 * noise((x + z) / 0.5, y / 6, 201) - 1.3, 0, 1);
  const light = (0.58 + 0.12 * up) * streak * (0.74 + 0.5 * noise(z / 0.8 + x, y / 0.9, 199));
  return [fold(x + z, 1.7), fold(n[1] > 0.8 ? z : y, 1.3), TEX.TILE, light];
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

/** How far along z the joint at z is off it at height y: the rock's side leans. */
const tilt = (z: number, y: number): number =>
  LEAN.joint * Math.sign(noise(z / 3, 5.5, 207) - 0.5) * clamp((y - 17) / 12, -1, 1);

/**
 * The cliffs' profile at z, from under their foot up to behind their lip; `end`: the block it is at the
 * end of, -1 the one before the joint at z, 1 the one after.
 */
const profile = (z: number, end = 0): Vec3[] => {
  const out: Vec3[] = [];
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
  const free = clamp(near / 1.5, 0, 1);
  let under = Math.min(surface(face(own, 0) - 0.8, z), surface(face(own, 0) - 2.5, z), 8) - 1.2;
  const crest = r.crest
    ? Math.max(hornBack(own) || HORN_X, face(own, last) + CREST.deep)
    : Math.min(Math.max(HORN_X, face(own, last) + 0.4), back - 0.1);
  // The relief jumps up right behind a chimney's face.
  const deep = face(own, 0) === face(own, last) ? 0.08 : ROUGH.in;
  for (let k = 0; k < WALLS; k++) {
    const top = (k === last && !r.crest ? r.deck : topOf(own, k)) + (lift * (k + 1)) / WALLS;
    const lean = free * LEAN.facet * (2 * facetAt(own, k, 211) - 1);
    const zAt = (y: number, t: number) => z + (end ? tilt(z, y) : lean * (t - 0.5));
    UP.forEach((u, i) => {
      const t = u + WANDER[i] * (2 * facetAt(own, k, 213 + i) - 1);
      const y = lerp(under, top, t);
      // Its corner leans along the rock's face, never further off the solid than ROUGH.
      const solid = face(near < 1.5 ? own : zAt(y, t), k);
      const x = face(own, k) + lerp(-ROUGH.out, deep, facetAt(own, k, 217 + i));
      out.push([clamp(x, solid - ROUGH.out, solid + deep), y, zAt(y, t)]);
    });
    const x = face(own, k);
    out.push([x + 0.14 + 0.2 * facetAt(own, k, 223), top + 0.01, zAt(top, 1)]);
    const next = k < last ? face(own, k + 1) : crest;
    out.push([(x + next) / 2, top + 0.02, zAt(top, 0.5)]);
    under = top + 0.01;
  }
  // The back of a crest, then the clifftop's edge.
  const deck = r.deck + lift;
  const zs = z + (end ? tilt(z, deck) : 0);
  out.push([crest, (r.crest ? topOf(own, last) : r.deck) + lift + 0.01, zs]);
  out.push([crest + 0.04, deck + 0.01, zs]);
  out.push([Math.max(back, crest + 0.1), deck + 0.01, zs]);
  out.push([Math.max(back, crest + 0.1) + 0.5, Math.min(surface(back + 0.6, z), deck) - 0.4, zs]);
  return out;
};

/** Points of a wall in a profile: up its face, its edge, and the ledge behind. */
const PER = UP.length + 2;
/** The x of a profile's face at height y, and of the rock's back there; nothing over its top. */
const spanAt = (p: Vec3[], r: Row, y: number): [number, number] | undefined => {
  for (let k = 0; k < WALLS; k++) {
    for (let i = k * PER; i < k * PER + PER - 2; i++) {
      const [[x0, y0], [x1, y1]] = [p[i], p[i + 1]];
      if (y <= y1) {
        const t = Math.min(Math.max((y - y0) / Math.max(y1 - y0, 1e-6), 0), 1);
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
const side = (o: number[], z: number, paint: Paint) => {
  const [a, b] = [rowAt(z - 0.01), rowAt(z + 0.01)];
  const [pa, pb] = [profile(z, -1), profile(z, 1)];
  const ys = [...pa, ...pb].map(v => v[1]).sort((u, v) => u - v);
  const quad = (x0: number[], x1: number[], y0: number, y1: number, way: number) => {
    const n: Vec3 = [0, 0, way];
    const at = (x: number, y: number) => {
      const v: Vec3 = [x, y, z + tilt(z, y)];
      return [...v, ...n, ...paint(v, n)];
    };
    const [p, q, r, s] = [at(x0[0], y0), at(x1[0], y0), at(x1[1], y1), at(x0[1], y1)];
    // Anticlockwise seen from the side it faces.
    o.push(...(way > 0 ? [p, q, r, p, r, s] : [p, r, q, p, s, r]).flat());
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

/** A column: rings up from its ledge, squarish, rough, flared at its foot, sunk in the wall behind it. */
const column = (o: number[], c: Column, tops: number[], s: number) => {
  const n = 18;
  const foot = c.wall ? tops[c.wall - 1] : surface(c.x0, (c.z0 + c.z1) / 2);
  const [cx, cz] = [(c.x0 + c.x1) / 2 + 0.3, (c.z0 + c.z1) / 2];
  const [a, b] = [(c.x1 - c.x0) / 2 + 0.3, (c.z1 - c.z0) / 2];
  const ring = (y: number, out: number, rough = 1): Vec3[] =>
    Array.from({ length: n }, (_, k) => {
      const t = (2 * Math.PI * k) / n;
      const [u, v] = [pow(Math.cos(t), 0.4), pow(Math.sin(t), 0.4)];
      const d = out + 0.16 * rough * (noise(2 * u + s, 2 * v + y / 1.2, 197) - 0.6);
      return [cx + u * (a + d), y, cz + v * (b + d)];
    });
  const rings = [-0.5, 0.15, 0.4, 0.62, 0.82].map((t, i) =>
    ring(t < 0 ? foot + t : foot + (c.top - foot) * t, 0.1 * (1 - i / 4)),
  );
  rings.push(
    ring(c.top - 0.2, 0.02),
    ring(c.top - 0.04, -0.05, 0.6),
    ring(c.top + 0.01, -0.3, 0.3),
  );
  rings.push([[cx, c.top + 0.02, cz]]);
  skin(o, rings, worn);
};

/** The cliffs and the climbs' columns. */
export const cliffs = (): number[] => {
  const o: number[] = [];
  const paint = granite(0.7);
  let rings: Vec3[][] = [];
  const stops = [-PAST, ...BENDS, FRAME.wide + PAST];
  stops.forEach((z, i) => {
    if (JOINTS.includes(z)) {
      rings.push(profile(z, -1));
      skin(o, rings, paint, false);
      side(o, z, paint);
      rings = [profile(z, 1)];
    } else {
      rings.push(profile(z));
    }
    const next = stops[i + 1] ?? z;
    const out = z < -ENDS || next > FRAME.wide + ENDS;
    const n = Math.ceil((next - z) / (out ? STEP_OUT : STEP));
    for (let j = 1; j < n; j++) {
      rings.push(profile(z + ((next - z) * j) / n));
    }
  });
  skin(o, rings, paint, false);
  // Its faces flat, their edges near sharp.
  for (let i = 1; i < FLAT; i++) {
    facet(o, 0);
  }
  CLIMBS.forEach((c, i) => c.columns.forEach((k, j) => column(o, k, BAY.tops[i], 10 * i + j)));
  facet(o, 0);

  return o;
};
