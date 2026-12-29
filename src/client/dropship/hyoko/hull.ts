// The Hyoko ship's hull: a dark core, white shells over it in four segments with cyan light in their joints, the mask
// of its nose, blunt and tall.
import type { Vec3 } from '../../mesh';
import { paired } from '../../caves/ship/kit';
import { facets } from '../../shape/sweep';
import {
  BLACK,
  CYAN,
  CYAN_DEEP,
  FROST,
  HULL,
  INK,
  JOINT,
  LAMP,
  SHELLS,
  SLATE,
  SNOW,
  STEEL,
} from './data';
import { bar } from '../lathe';
import { box, partOf, plateOn } from '../solid';
import type { Quad } from '../solid';
import { stations } from '../stations';
import { eye, flat, off, shell, strip } from './shell';

const { outline, faceOf } = stations(HULL);
const ROOF = 3;

/** The hull's rear end: its outline (x, y) and its z. */
export const stern = () => ({ at: outline(0), z: HULL[0][0] });

const inside = (q: Quad): Vec3 => [0, 2, (q[0][2] + q[1][2]) / 2];

export const hull = (out: number[], lod: number, paint: number[]) => {
  const rings = HULL.map((s, k) => outline(k).map(([x, y]): Vec3 => [x, y, s[0]]));
  const nose = HULL[HULL.length - 1][0];
  const tip: Vec3[] = [[0, 1.75, nose - 0.02]];
  if (!lod) {
    far(out, [...rings, tip], paint);
    return;
  }
  facets(out, [...rings, tip], () => INK);
  const coat = { snow: SNOW, frost: FROST, slate: SLATE, glass: BLACK, paint };
  const plate = (o: number[], seed: number) => {
    const { k, i, u, w, t, coat: c } = SHELLS[seed];
    const q = partOf(faceOf(k, i), u, w);
    const cut = c === 'snow' && (u[1] - u[0]) * (w[1] - w[0]) > 0.1;
    shell(o, q, coat[c], { from: inside(q), t, lod, seed: 401 + seed, cut });
  };
  SHELLS.forEach(({ i }, seed) => {
    if (i === ROOF) {
      plate(out, seed);
    }
  });
  paired(out, o => {
    SHELLS.forEach(({ i }, seed) => {
      if (i !== ROOF) {
        plate(o, seed);
      }
    });
    joints(o);
    // The line of light under the visor, on the cheek.
    const q = faceOf(2, 2);
    flat(o, off(strip(q, [0.03, 0.8], 0.33, 0.028), inside(q), 0.07), inside(q), CYAN, -2);
    if (lod > 2) {
      close(o);
    }
  });
  for (const u of JOINT.at) {
    const q = partOf(faceOf(0, ROOF), [u - JOINT.half, u + JOINT.half], [0, 1]);
    flat(out, off(q, inside(q), JOINT.t), inside(q), CYAN, -2);
  }
  mask(out, lod, nose, paint);
  if (lod > 2) {
    belly(out);
  }
};

/** From afar: the core and its shells in one skin, its joints, its visor, its painted brow. */
const far = (out: number[], rings: Vec3[][], paint: number[]) => {
  const n = rings[0].length;
  facets(out, rings, (k, j) => {
    // Round from the belly's right edge: 0 low, 1 the flank, 2 the shoulder, 3 the roof, then back down.
    const i = Math.min(j, n - 2 - j);
    if (j === n - 1 || i === 0) {
      return INK;
    }
    if (k === 2 && i > 1) {
      return BLACK;
    }
    return i === ROOF ? (k === 3 ? paint : FROST) : k > 3 ? SLATE : SNOW;
  });
  const lines = (o: number[], i: number) => {
    for (const u of JOINT.at.slice(0, 2)) {
      const q = partOf(faceOf(0, i), [u - 0.02, u + 0.02], [0.1, 1]);
      flat(o, off(q, inside(q), 0.03), inside(q), CYAN, -2);
    }
  };
  paired(out, o => lines(o, 2));
};

const joints = (o: number[]) => {
  for (const u of JOINT.at) {
    for (const i of [1, 2]) {
      const q = partOf(faceOf(0, i), [u - JOINT.half, u + JOINT.half], [i === 1 ? 0.04 : 0, 1]);
      flat(o, off(q, inside(q), JOINT.t), inside(q), i === 1 ? CYAN_DEEP : CYAN, -2);
    }
  }
};

/** The nose's flat front: a white chin, a slit of sensors, two white cheeks each side of the vermilion stroke. */
const mask = (out: number[], lod: number, z: number, paint: number[]) => {
  const from: Vec3 = [0, 1.7, z + 2];
  const at = (p: readonly (readonly [number, number])[]) =>
    p.map(([x, y]): Vec3 => [x, y, z]) as unknown as Quad;
  const chin = at([
    [-0.56, 1.25],
    [0.56, 1.25],
    [0.75, 1.5],
    [-0.75, 1.5],
  ]);
  shell(out, chin, SNOW, { from, t: 0.08, lod, seed: 451 });
  const stroke = at([
    [-0.17, 1.72],
    [0.17, 1.72],
    [0.17, 2.27],
    [-0.17, 2.27],
  ]);
  shell(out, stroke, paint, { from, t: 0.09, lod, seed: 452 });
  flat(
    out,
    at([
      [-0.66, 1.585],
      [0.66, 1.585],
      [0.66, 1.63],
      [-0.66, 1.63],
    ]).map(([x, y]): Vec3 => [x, y, z - 0.045]) as unknown as Quad,
    from,
    CYAN,
    -2,
  );
  paired(out, o => {
    const cheek = at([
      [0.21, 1.72],
      [0.75, 1.72],
      [0.68, 1.98],
      [0.21, 2.26],
    ]);
    shell(o, cheek, SNOW, { from, t: 0.08, lod, seed: 453 });
    if (lod > 2) {
      // Landing lamps in the chin, a lens at each end of the slit.
      box(o, [0.42, 1.37, z - 0.085], [0.12, 0.04, 0.012], BLACK, { foot: 1 });
      box(o, [0.42, 1.37, z - 0.095], [0.1, 0.025, 0.01], LAMP, { l: -2, foot: 1 });
      bar(o, [0.7, 1.607, z + 0.04], [0.7, 1.607, z - 0.075], [0.065, 0.055], 10, SLATE, 'b');
      eye(o, [0.7, 1.607, z - 0.076], [0, 0, -1], 0.03, 8);
    }
  });
};

/** Seen close: sensor strips and vents on the flank, handholds by the stern, actuators in the joints. */
const close = (o: number[]) => {
  const flank = faceOf(0, 1);
  const from: Vec3 = [0, 2, 1];
  // Between the legs: a grille of cooling fins under the shells' edge, in a slate frame.
  const vent = off(partOf(flank, [0.56, 0.7], [0.34, 0.6]), from, 0.132);
  plateOn(o, vent, SLATE, { from, t: 0.02, lod: 2, seed: 461 });
  for (let k = 0; k < 5; k++) {
    const v = 0.14 + 0.18 * k;
    const fin = partOf(off(vent, from, 0.022), [0.06, 0.94], [v - 0.05, v + 0.05]);
    flat(o, fin, from, k === 4 ? CYAN_DEEP : BLACK, k === 4 ? -2 : -1);
  }
  // A line of sensors along the shoulder of two shells.
  const over = faceOf(0, 2);
  for (const u of [
    [0.05, 0.16],
    [0.83, 0.95],
  ] as const) {
    const line = off(strip(over, u, 0.1, 0.05), from, 0.134);
    flat(o, line, from, BLACK);
    for (const [a, b] of [
      [0.04, 0.3],
      [0.36, 0.44],
      [0.5, 0.58],
    ] as const) {
      flat(o, partOf(off(line, from, 0.004), [a, b], [0.3, 0.7]), from, CYAN, -2);
    }
  }
  // Small rams in the joints, that let the shells move.
  for (const u of JOINT.at) {
    const z = HULL[0][0] + (HULL[1][0] - HULL[0][0]) * u;
    for (const [x, y] of [
      [1.73, 2.05],
      [1.36, 2.99],
    ]) {
      bar(o, [x, y, z + 0.13], [x, y, z], [0.035, 0.035], 6, SLATE, true);
      bar(o, [x, y, z], [x, y, z - 0.13], [0.02, 0.02], 5, STEEL);
    }
  }
  // Handholds up the rear shell.
  for (const y of [1.98, 2.24, 2.5]) {
    const x = 1.8 - 0.087 * (y - 1.5);
    box(o, [x, y, 4.17], [0.03, 0.014, 0.1], SLATE);
  }
};

/** Its belly, seen from under as it lands: slate plates, a keel, a line of light, the sensors' dome. */
const belly = (out: number[]) => {
  const y = HULL[0][2];
  for (const [a, b] of [
    [4.2, 2.9],
    [2.76, 1.05],
    [0.93, -0.75],
    [-0.87, -2.35],
  ]) {
    box(out, [0, y - 0.025, (a + b) / 2], [1.12, 0.025, (a - b) / 2], SLATE, { but: [1], foot: 1 });
  }
  box(out, [0, y - 0.06, 0.9], [0.16, 0.05, 3.1], INK, { but: [1], foot: 1 });
  box(out, [0, y - 0.112, 0.9], [0.03, 0.006, 2.9], CYAN, { l: -2, foot: 1 });
  bar(out, [0, y, -3], [0, y - 0.12, -3], [0.3, 0.24], 12, SLATE);
  bar(out, [0, y - 0.1, -3], [0, y - 0.22, -3], [0.2, 0.09], 10, BLACK, 'b');
};
