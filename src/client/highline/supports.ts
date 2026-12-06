// What holds Highline's raised pieces up: each brush with nothing under it (map.ts) gets the steel
// a builder would have put there, drawn only. Every piece stays against a wall, under the brush it
// carries, or inside a brush, so none stands where a player runs and none looks like a floor.
// Red's half is written, its twin is the mirror (parts.ts); the centre line's pieces are written once.
import { HIGHLINE } from '../../shared/map';
import type { WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import type { Out } from './parts';
import { BRIGHT, bar, column, cube, ibeam, mirror } from './parts';

/** The raised brushes of red's half and of the centre this file holds up, [min, max] as in map.ts; supports.test.ts finds each in HIGHLINE. */
export const RAISED = {
  /** The banners on the Spire's west and south faces. */
  bannerWest: [
    [11.6, 12, 222],
    [12, 25.8, 232],
  ],
  bannerSouth: [
    [28, 12, 211.4],
    [31, 25.5, 212],
  ],
  /** The viaduct's wall over the catch roof's gap, against the catch building's west face. */
  viaduct: [
    [14, 18, 147],
    [15, 32, 164],
  ],
  /** The first ledge of Midtown's ladder up the Spire, across the gap between the forecourt and the tower. */
  midtown: [
    [33, 19, 209],
    [37, 21.2, 212],
  ],
  /** The first ledge off the plaza toward Midtown. */
  plaza: [
    [36, 15, 135],
    [40, 17.2, 138],
  ],
  /** The Lowline's sign to slide under. */
  sign: [
    [80, 15.7, 158],
    [96, 17.7, 162],
  ],
  /** The glass canopy over the dais (centre). */
  canopy: [
    [34.6, 21.5, 112.6],
    [52.2, 21.9, 127.4],
  ],
  /** The Spine's beam over the plaza (centre). */
  beam: [
    [15.35, 25.5, 106],
    [15.85, 26, 134],
  ],
} satisfies Record<string, [Vec3, Vec3]>;

/** The x of Midtown's three ledges against the Spire (map.ts ladder(33, 209, 7, ...)) and of the plaza's two (ladder(36, 135, 18, ...)). */
export const MIDTOWN_X = [33, 40, 47];
export const PLAZA_X = [36, 54];
/** The roof under the Lowline's sign (map.ts roof(76, 138, 100, 181, 14.5)), and the x of the sign's columns. */
export const LOWLINE_ROOF = 14.5;
export const SIGN_COLUMNS = [80.65, 95.35];

/**
 * A banner hung flat on a wall: a clamp bar across its top and its bottom, each held off the wall
 * by an arm past either end. `axis` is the wall's normal axis, `wall` where the wall is.
 */
const banner = (o: Out, [min, max]: [Vec3, Vec3], axis: 0 | 2, wall: number) => {
  const out = min[axis] < wall ? -1 : 1;
  const across = axis == 0 ? 2 : 0;
  const deep = max[axis] - min[axis];
  const off = wall + out * (deep + 0.06);
  const at = (a: number, y: number, s: number): Vec3 => {
    const p: Vec3 = [0, y, 0];
    p[axis] = a;
    p[across] = s;
    return p;
  };
  const [s0, s1] = [min[across] - 0.4, max[across] + 0.4];
  for (const y of [max[1] - 0.06, min[1] + 0.06]) {
    bar(o, at(off, y, s0), at(off, y, s1), 0.22, BRIGHT);
    for (const s of [s0 + 0.08, s1 - 0.08]) {
      bar(o, at(wall, y, s), at(off, y, s), 0.1);
      // The plate the arm is bolted to.
      const [p, q] = [at(wall, y - 0.18, s - 0.14), at(wall + out * 0.03, y + 0.18, s + 0.14)];
      cube(
        o,
        p.map((v, i) => Math.min(v, q[i])) as Vec3,
        p.map((v, i) => Math.max(v, q[i])) as Vec3,
      );
    }
  }
};

/**
 * The viaduct's wall: it stands on a plate girder from tower face to tower face, its ends built
 * into them, and the girder is braced every couple of metres into the catch building's face under it.
 */
const viaduct = (o: Out) => {
  const [min, max] = RAISED.viaduct;
  ibeam(o, 2, min[2] - 0.3, max[2] + 0.3, (min[0] + max[0]) / 2, min[1], 1.2, 0.7);
  const n = 8;
  for (let k = 0; k < n; k++) {
    const z = min[2] + ((k + 0.5) * (max[2] - min[2])) / n;
    bar(
      o,
      [min[0] + 0.15, min[1] - 0.65, z],
      [max[0] - 0.03, min[1] - 2.4, z],
      0.16,
      undefined,
      [0, 0, 1],
    );
    cube(o, [max[0] - 0.05, min[1] - 2.65, z - 0.2], [max[0], min[1] - 2.15, z + 0.2]);
  }
};

/**
 * A ledge across a gap or off a face: two I-beams under it along z from `z0` to `z1`, each with a
 * knee brace from the face at `face` (its z) out `reach` to it, under the ledge's top `y`. The
 * plaza's ledges hang off Midtown's wall this way, their beams built into it across the gap.
 */
const ledge = (
  o: Out,
  x0: number,
  y: number,
  z0: number,
  z1: number,
  face: number,
  toward: number,
  reach = 2.4,
) => {
  for (const x of [x0 + 0.7, x0 + 3.3]) {
    ibeam(o, 2, z0, z1, x, y, 0.3, 0.45);
    bar(o, [x, y - 2.1, face], [x, y - 0.43, face + toward * reach], 0.14, undefined, [1, 0, 0]);
    cube(
      o,
      [x - 0.18, y - 2.35, Math.min(face, face - toward * 0.03)],
      [x + 0.18, y - 1.85, Math.max(face, face - toward * 0.03)],
    );
  }
};

/**
 * The Lowline's sign: an I-beam column under each end, standing on the roof on a base plate, a cap
 * plate under the sign. The columns stand inside the sign's footprint, 0.1 m in from its ends.
 */
const sign = (o: Out) => {
  const [min, max] = RAISED.sign;
  const z = (min[2] + max[2]) / 2;
  for (const x of SIGN_COLUMNS) {
    column(o, x, z, LOWLINE_ROOF, min[1], 0.3);
  }
};

/**
 * The canopy, red's half of it (z from the centre line): a ring beam on the four posts, purlins
 * across it under the glass, and a knee brace from each post to the ring both ways.
 */
const canopy = (o: Out) => {
  const [y, mid] = [21.5, 120];
  const [xa, xb, zc] = [35.4, 51.4, 126.6];
  ibeam(o, 0, xa - 0.15, xb + 0.15, zc, y, 0.3, 0.42);
  for (const x of [xa, xb]) {
    ibeam(o, 2, mid, zc + 0.15, x, y, 0.3, 0.42);
  }
  for (const x of [39.4, 43.4, 47.4]) {
    ibeam(o, 2, mid, zc - 0.15, x, y, 0.18, 0.26);
  }
  for (const [x, dx] of [
    [xa, 1],
    [xb, -1],
  ]) {
    bar(o, [x, y - 1.5, zc], [x + dx * 1.3, y - 0.4, zc], 0.14, undefined, [0, 0, 1]);
    bar(o, [x, y - 1.5, zc], [x, y - 0.4, zc - 1.3], 0.14, undefined, [1, 0, 0]);
  }
};

/**
 * The Spine's beam, red's end: a bearing bracket under it at the tower's face, a knee brace into
 * the face, and the tie of an under-slung truss from the end down to the post at the middle.
 */
const beam = (o: Out) => {
  const [min, max] = RAISED.beam;
  const x = (min[0] + max[0]) / 2;
  const face = max[2];
  cube(o, [min[0] - 0.05, min[1] - 0.55, face - 0.9], [max[0] + 0.05, min[1], face]);
  bar(o, [x, min[1] - 2.2, face], [x, min[1] - 0.05, face - 1.9], 0.16, undefined, [1, 0, 0]);
  bar(o, [x, min[1] - 0.1, face - 0.6], [x, min[1] - 1.7, 120], 0.1, undefined, [1, 0, 0]);
};

/** The post of the Spine beam's truss at the centre line, written once. */
const once = (o: Out) => {
  const [min, max] = RAISED.beam;
  const x = (min[0] + max[0]) / 2;
  bar(o, [x, min[1] - 1.75, 120], [x, min[1], 120], 0.12, undefined, [1, 0, 0]);
};

/** Red's half of the steel, and the pieces of the centre that are mirrored. */
const half = (): number[] => {
  const o: Out = [];
  banner(o, RAISED.bannerWest as [Vec3, Vec3], 0, 12);
  banner(o, RAISED.bannerSouth as [Vec3, Vec3], 2, 212);
  viaduct(o);
  for (const x of MIDTOWN_X) {
    ledge(o, x, 19, 208.7, 212.3, 212, -1);
  }
  for (const x of PLAZA_X) {
    ledge(o, x, 15, 135.05, 140.3, 140, -1, 1.6);
  }
  sign(o);
  canopy(o);
  beam(o);
  return o;
};

/** Highline's supports, both halves (vertices in the format of mesh.ts); none for another map. */
export const supports = (def: WorldDef): number[] => {
  if (def.brushes !== HIGHLINE.brushes) {
    return [];
  }
  const h = half();
  const o: Out = [];
  once(o);
  return [...h, ...mirror(h), ...o];
};
