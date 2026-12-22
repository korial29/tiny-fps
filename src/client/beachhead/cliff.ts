// The landing's cliffs (the user, 2026-12-22), a blockout: the rock's walls and ledges as one skin
// over the boxes of shared/beachhead/climb.ts, from the same faces (shared/beachhead/cliff.ts), and
// the climbs' columns, each a rough block with a rounded top over its box. Landfall's granite
// (TEX.ROCK, granite.ts). Drawn at most ROUGH outside its boxes, never inside them.
import { BAY, JOINTS, WALLS, face, LIP_Y, topOf } from '../../shared/beachhead/cliff';
import { CLIMBS, backAt, type Column } from '../../shared/beachhead/climb';
import { FRAME } from '../../shared/beachhead/frame';
import { gy } from '../../shared/beachhead/ground';
import { noise } from '../../shared/maths/noise';
import { TEX } from '../../shared/types';
import { facet } from '../jungle/rocks';
import type { Vec3 } from '../mesh';
import { pow } from '../shape/vec';
import { skin, type Paint } from '../shape/sweep';

/** Metres the rock stands out of its boxes at most, and how far past the beach's ends it is drawn. */
const [ROUGH, PAST] = [0.35, 22];
/** Metres along z between two of its profiles in play, and past the ends. */
const [STEP, STEP_OUT] = [1, 3];
/** Metres either side of where two blocks meet that their profiles are drawn: the rock's side between. */
const JOINT = 0.12;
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
 * The climbs' columns: bare grey stone (TEX.STONE), not the cliffs' granite, whose 6 cm crystals looked
 * like pebbles on a block this near the eye (the user, 2026-12-22), pale and paler on their worn tops: the
 * climbs read from the beach. u runs round the block with no seam (x + z), v up it.
 */
const worn: Paint = ([x, y, z], n) => {
  const up = Math.min(Math.max((n[1] - 0.3) / 0.5, 0), 1);
  // Under 2: past it the shader draws the vertex black.
  const light = (1.4 + 0.35 * up) * (0.9 + 0.2 * noise(z / 1.7, y / 1.3, 199));
  return n[1] > 0.8
    ? [x / 1.6, z / 1.6, TEX.STONE, light]
    : [(x + z) / 1.6, y / 1.6, TEX.STONE, light];
};

/** The cliffs' profile at z, from under their foot up to behind their lip. */
const profile = (z: number): Vec3[] => {
  const out: Vec3[] = [];
  const back = backAt(z);
  // Past the beach's ends the ground rises into the headlands, and the rock with it.
  const lift = Math.max(gy(back + 1, z) - LIP_Y - 0.6, 0);
  let under = Math.min(gy(face(z, 0) - 0.8, z), 8) - 1;
  for (let k = 0; k < WALLS; k++) {
    const x = face(z, k);
    const top = topOf(z, k) + (lift * (k + 1)) / WALLS;
    for (const t of UP) {
      const y = under + (top - under) * t;
      out.push([x - 0.08 - ROUGH * bump(z, y, 183 + k) * (1.15 - 0.5 * t), y, z]);
    }
    out.push([x + 0.12, top + 0.01, z]);
    const next = k < WALLS - 1 ? face(z, k + 1) : back;
    out.push([(x + next) / 2, top + 0.02 + 0.05 * bump(z, x, 193), z]);
    under = top + 0.01;
  }
  const up = Math.max(gy(back, z), LIP_Y + lift);
  out.push([back + 0.2, up + 0.03, z], [back + 0.8, gy(back + 0.8, z) - 0.4, z]);
  return out;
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
      const d = out + 0.22 * rough * noise(2 * u + s, 2 * v + y / 1.2, 197);
      return [cx + u * (a + d), y, cz + v * (b + d)];
    });
  const rings = [-0.5, 0.15, 0.4, 0.62, 0.82].map((t, i) =>
    ring(t < 0 ? foot + t : foot + (c.top - foot) * t, 0.28 * (1 - i / 4)),
  );
  rings.push(ring(c.top - 0.2, 0), ring(c.top - 0.04, -0.08, 0.6), ring(c.top + 0.01, -0.3, 0.3));
  rings.push([[cx, c.top + 0.02, cz]]);
  skin(o, rings, worn);
};

/** The cliffs and the climbs' columns. */
export const cliffs = (): number[] => {
  const o: number[] = [];
  const rings: Vec3[][] = [];
  const zs = JOINTS.flatMap(z => [z - JOINT, z + JOINT]);
  for (let z = -PAST; z <= FRAME.wide + PAST; z += z < -4 || z > FRAME.wide + 3 ? STEP_OUT : STEP) {
    if (JOINTS.every(j => Math.abs(z - j) > 0.4)) {
      zs.push(z);
    }
  }
  zs.sort((a, b) => a - b).forEach(z => rings.push(profile(z)));
  skin(o, rings, granite(0.7), false);
  CLIMBS.forEach((c, i) => c.columns.forEach((k, j) => column(o, k, BAY.tops[i], 10 * i + j)));
  facet(o, 0);
  return o;
};
