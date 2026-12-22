// The landing's cliffs (the user, 2026-12-22): the rock's walls and ledges as one skin over the strips
// their boxes are made of (shared/beachhead/climb.ts ROWS), so that the drawn rock and the solid one
// are the same (solid.test.ts holds them within 15 cm), and the climbs' columns, each a rough block
// with a rounded top over its box. Landfall's granite (TEX.ROCK, granite.ts).
import { BAY, HORN_X, WALLS, face, LIP_Y, topOf } from '../../shared/beachhead/cliff';
import { CLIMBS, ENDS, ROWS, STRIP, type Column, type Row } from '../../shared/beachhead/climb';
import { FRAME } from '../../shared/beachhead/frame';
import { gy } from '../../shared/beachhead/ground';
import { noise } from '../../shared/maths/noise';
import { TEX } from '../../shared/types';
import { facet } from '../jungle/rocks';
import type { Vec3 } from '../mesh';
import { pow } from '../shape/vec';
import { skin, type Paint } from '../shape/sweep';

/** Metres the drawn rock stands out of its boxes and in from their faces at most. */
const ROUGH = { out: 0.05, in: 0.2 };
/** How far past the beach's ends it is drawn, and the metres between two of its profiles there. */
const [PAST, STEP_OUT] = [22, 3];
/** Two strips whose faces or tops are further apart than this are drawn as a break of the rock, its side between (side()); nearer, sloping into one another; a strip within `flat` m of the line between its neighbours is not drawn. */
const BREAK = { face: 0.45, top: 0.3, flat: 0.04 };
/** A wall's points up its face, shares of its height. */
const UP = [0, 0.2, 0.4, 0.6, 0.8, 0.94];

const bump = (z: number, y: number, s: number) =>
  0.6 * noise(z / 2.6, y / 2.1, s) + 0.4 * noise(z / 9, y / 0.8, s + 1);

/** Granite, its texture along the face a vertex turns to, darker toward the cliffs' foot and in their hollows. */
const granite =
  (light: number): Paint =>
  (p, n) => {
    const [ax, ay, az] = n.map(Math.abs);
    const [u, v] = ay > Math.max(ax, az) ? [p[0], p[2]] : ax > az ? [p[2], p[1]] : [p[0], p[1]];
    const deep = 0.8 + 0.2 * Math.min(Math.max((p[1] - 4) / 10, 0), 1);
    return [u, v, TEX.ROCK, light * deep * (0.86 + 0.2 * noise(p[2] / 5, p[1] / 3, 187))];
  };

/**
 * The climbs' columns: the cliffs' own granite, bleached, their tops as pale once in the sun, so that the climbs
 * read from the beach and belong to the rock. They were bare grey stone, not to show the granite's 6 cm
 * crystals near the eye (the user, 2026-12-22), and looked artificial on the beige cliff (the user, the same day).
 */
const worn: Paint = (p, n) => {
  const up = Math.min(Math.max((n[1] - 0.3) / 0.5, 0), 1);
  // Under 2: past it the shader draws the vertex black.
  const light = (0.88 - 0.06 * up) * (0.92 + 0.16 * noise(p[2] / 1.7, p[1] / 1.3, 199));
  return [p[0] + p[2], n[1] > 0.8 ? p[2] : p[1], TEX.ROCK, light];
};

/** The cliffs' profile over the strip `r` at z, from under their foot up to behind their lip; `lift` raises it past the beach's ends. */
const profile = (r: Omit<Row, 'z0'>, z: number, lift = 0): Vec3[] => {
  const out: Vec3[] = [];
  let under = Math.min(gy(r.x[0] - 0.8, z), 8) - 1;
  const last = WALLS - 1;
  // As far back as a crest beside it runs, so that the side of one is no wider than its rock.
  const crest = r.crest || Math.min(Math.max(HORN_X, r.x[last] + 0.4), r.back - 0.1);
  for (let k = 0; k < WALLS; k++) {
    const x = r.x[k];
    const top = r.top[k] + (lift * (k + 1)) / WALLS;
    for (const t of UP) {
      const y = under + (top - under) * t;
      out.push([
        x - ROUGH.out + (ROUGH.out + ROUGH.in) * bump(z, y, 183 + k) * (1 - 0.6 * t),
        y,
        z,
      ]);
    }
    out.push([x + 0.1, top + 0.01, z]);
    const next = k < last ? r.x[k + 1] : crest;
    out.push([(x + next) / 2, top + 0.02 + 0.04 * bump(z, x, 193), z]);
    under = top + 0.01;
  }
  // The back of a crest, then the clifftop's edge.
  const deck = r.deck + lift;
  out.push([crest, r.top[last] + lift + 0.01, z], [crest + 0.04, deck + 0.01, z]);
  out.push([Math.max(r.back, crest + 0.1), deck + 0.01, z]);
  out.push([Math.max(r.back, crest + 0.1) + 0.5, Math.min(gy(r.back + 0.6, z), deck) - 0.4, z]);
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
 * The rock's bare side at z, where the strip `a` (toward z 0) meets the unlike strip `b`: at each
 * height from the face of the one that stands out to the other's, or to its own back where the other has no rock.
 */
const side = (o: number[], a: Row, b: Row, z: number, paint: Paint) => {
  const [pa, pb] = [profile(a, z), profile(b, z)];
  const ys = [...pa, ...pb].map(v => v[1]).sort((u, v) => u - v);
  const quad = (x0: number[], x1: number[], y0: number, y1: number, way: number) => {
    const n: Vec3 = [0, 0, way];
    const at = (x: number, y: number) => {
      const v: Vec3 = [x, y, z];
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
  const foot = c.wall ? tops[c.wall - 1] : gy(c.x0, (c.z0 + c.z1) / 2);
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
  let rings: Vec3[][] = [];
  const paint = granite(0.7);
  // Past the beach's ends, behind the headlands' face: the faces themselves, the ground rising with them.
  const beyond = (z: number) => {
    const x = Array.from({ length: WALLS }, (_, k) => face(z, k));
    const back = x[WALLS - 1] + 3;
    const top = x.map((_, k) => Math.min(topOf(z, k), LIP_Y));
    rings.push(
      profile(
        { x, top, crest: 0, back, deck: LIP_Y },
        z,
        Math.max(gy(back + 1, z) - LIP_Y - 0.6, 0),
      ),
    );
  };
  for (let z = -PAST; z < ROWS[0].z0; z += STEP_OUT) {
    beyond(z);
  }
  const far = (a: Row, b: Row, k: number) =>
    Math.max(Math.abs(a.x[k] - b.x[k]) - BREAK.face, Math.abs(a.top[k] - b.top[k]) - BREAK.top) > 0;
  const breaks = (a: Row, b: Row) =>
    a.x.some((_, k) => far(a, b, k)) || !a.crest !== !b.crest || Math.abs(a.back - b.back) > 1;
  const all = (r: Row) => [...r.x, ...r.top, r.crest, r.back, r.deck];
  let drawn = 0;
  ROWS.forEach((r, i) => {
    const [a, b] = [ROWS[i - 1], ROWS[i + 1]];
    const [cut, next] = [!a || breaks(a, r), !b || breaks(r, b)];
    if (cut && a) {
      skin(o, rings, paint, false);
      side(o, a, r, r.z0, paint);
      rings = [];
    }
    if (cut) {
      rings.push(profile(r, r.z0));
    }
    const between =
      !cut &&
      !next &&
      drawn === i - 1 &&
      all(r).every((v, k) => Math.abs(v - (all(a)[k] + all(b)[k]) / 2) < BREAK.flat);
    if (!(cut && next) && !between) {
      rings.push(profile(r, r.z0 + STRIP / 2));
      drawn = i;
    }
    if (next) {
      rings.push(profile(r, r.z0 + STRIP));
    }
  });
  for (let z = FRAME.wide + ENDS + STEP_OUT; z <= FRAME.wide + PAST; z += STEP_OUT) {
    beyond(z);
  }
  skin(o, rings, paint, false);
  CLIMBS.forEach((c, i) => c.columns.forEach((k, j) => column(o, k, BAY.tops[i], 10 * i + j)));
  facet(o, 0);
  return o;
};
