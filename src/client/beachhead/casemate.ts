// The landing's casemates (docs/ASSAULT.md "The bunkers and the laser machine guns"): round-fronted,
// dug into the slope of their spur, a wide slit under an overhanging visor facing the sea, a door
// at the back onto the passage up to the trench, sandbag wings each side of the front. In plan a
// superellipse, round at the front and squarer at the back, over the ghost boxes of
// shared/beachhead/works.ts casemate(); its walls swept with bevelled edges, its roof a rounded lid.
// Large surfaces: TEX.CONCRETE. The gun on its pivot is the weapon's own model (not here): only its
// pedestal.
import { BUNKERS, CASEMATE } from '../../shared/beachhead/frame';
import { FLOORS, gy } from '../../shared/beachhead/ground';
import { along, GUN, wingsOf } from '../../shared/beachhead/works';
import { BAG } from '../../shared/beachhead/cover';
import type { Vec3 } from '../mesh';
import { rod } from '../shape/lathe';
import { skin } from '../shape/sweep';
import { pow } from '../shape/vec';
import { bags } from './bags';
import { band } from './band';
import { CONCRETE, SOD, STEEL } from './data';
import { concrete, flat } from './paint';

/** The front's roundness (a superellipse's exponent: 1 an ellipse, less squarer), and metres between two points of a straight. */
const [FRONT, STEP] = [0.75, 0.5];

/**
 * A plan round the middle line z = bz, as a closed loop of x, z from the back's middle toward +z: the
 * back straight at x `xb`, its corners rounded `rc`, the sides straight at ±`b` to x `xs`, the front a
 * half superellipse out to x `xf` at its middle. `door` leaves out the back's middle that wide (an
 * open path from one jamb round to the other).
 */
const loop = (bz: number, xb: number, xs: number, xf: number, b: number, rc: number, door = 0) => {
  const half: [number, number][] = [];
  for (let z = door / 2; z < b - rc - 1e-6; z += STEP) {
    half.push([xb, bz + z]);
  }
  for (let k = 0; k <= 6; k++) {
    const t = (k / 6) * (Math.PI / 2);
    half.push([xb - rc + rc * Math.cos(t), bz + b - rc + rc * Math.sin(t)]);
  }
  for (let x = xb - rc - STEP; x > xs + 1e-6; x -= STEP) {
    half.push([x, bz + b]);
  }
  for (let k = 0; k <= 24; k++) {
    const t = Math.PI / 2 + (k / 24) * (Math.PI / 2);
    half.push([xs + (xs - xf) * pow(Math.cos(t), FRONT), bz + b * pow(Math.sin(t), FRONT)]);
  }
  const other = half
    .slice(door ? 0 : 1, -1)
    .reverse()
    .map(([x, z]): [number, number] => [x, 2 * bz - z]);
  return [...half, ...other];
};

/** One casemate at (bx, bz) on its floor f. */
const casemate = (o: number[], bx: number, bz: number, f: number) => {
  const { inside, wall, bulge, apron, sill, slit, slitHalf, ceil, roof, visor, door, doorH } =
    CASEMATE;
  const paint = concrete(CONCRETE.casemate, f);
  // The walls' middle line: the back's, the sides', the front's round its middle.
  const [xb, xs, xf, b, rc] = [
    bx + inside[1] + wall / 2,
    bx - 1,
    bx + inside[0] - wall / 2,
    inside[2] + wall / 2,
    1,
  ];
  const inSlit = ([x, z]: [number, number]) => x < xs - 0.5 && Math.abs(z - bz) < slitHalf;
  const walls = loop(bz, xb, xs, xf, b, rc, door);
  band(o, walls, wall / 2, i => [f - 0.6, f + (inSlit(walls[i]) ? sill : ceil)], paint);
  // The bulge's low apron in front of the slit: the gun looks down over it.
  const out = wall / 2 + bulge / 2;
  const apronLine = loop(bz, xb, xs - out, xf - out, b + out, rc)
    .filter(([x, z]) => x < xs - 1 && Math.abs(z - bz) < 0.6 * inside[2])
    .sort((p, q) => q[1] - p[1]);
  band(o, apronLine, bulge / 2, () => [f - 0.6, f + apron], paint);
  // The lip over the slit, into its cheeks either side.
  const lip = loop(bz, xb, xs, xf, b, rc).filter(
    ([x, z]) => x < xs - 0.3 && Math.abs(z - bz) < slitHalf + 0.6,
  );
  lip.sort((p, q) => q[1] - p[1]);
  band(o, lip, wall / 2, () => [f + sill + slit, f + ceil + 0.05], paint);
  // The lintel over the door.
  band(
    o,
    [
      [xb, bz - door / 2 - 0.4],
      [xb, bz + door / 2 + 0.4],
    ],
    wall / 2,
    () => [f + doorH, f + ceil + 0.05],
    paint,
  );
  // The roof: a lid out past the walls, furthest over the front as the visor, its edge rounded, its
  // top domed a little; its underside the ceiling inside.
  const edge = loop(
    bz,
    xb + wall / 2 + 0.3,
    xs,
    xf - wall / 2 - visor - 0.2,
    b + wall / 2 + 0.3,
    rc + 0.5,
  );
  const lc = (xb + xf) / 2;
  const lid = (k: number, y: number) =>
    edge.map(([x, z]): Vec3 => [lc + (x - lc) * k, y, bz + (z - bz) * k]);
  const [y0, y1] = [f + ceil, f + ceil + roof];
  // Its top under sod, the hill's grass grown over the earth thrown on it; its edge bare concrete.
  const sod = flat(SOD);
  const lidPaint = (p: Vec3, n: Vec3) => (n[1] > 0.8 && p[1] > y1 - 0.02 ? sod(p, n) : paint(p, n));
  skin(
    o,
    [
      [[lc, y0, bz]],
      lid(0.97, y0),
      lid(1, y0 + 0.12),
      lid(1, y1 - 0.18),
      lid(0.985, y1),
      lid(0.7, y1 + 0.16),
      [[lc, y1 + 0.24, bz]],
    ],
    lidPaint,
  );
  // The gun's pedestal in the slit: the gun itself is the weapon's model.
  const gx = bx + inside[0] + GUN.back;
  rod(o, 1, [gx, f, bz], [gx, f + GUN.up - 0.15, bz], [1, 0, 0], 0.14, STEEL);
  // The sandbag wings.
  wingsOf(bx, bz).forEach((w, s) => bags(o, along(w, BAG.step), BAG.courses, gy, 700 + bz + s));
};

/** Both casemates. */
export const casemates = (): number[] => {
  const o: number[] = [];
  BUNKERS.forEach(([bx, bz], k) => casemate(o, bx, bz, FLOORS[k]));
  return o;
};
