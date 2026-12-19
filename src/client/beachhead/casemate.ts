// The landing's casemates (docs/ASSAULT.md "The bunkers and the laser machine guns"): round-fronted,
// dug into the slope of their spur, a wide slit under an overhanging visor facing the sea, a door
// at the back onto the passage up to the trench, sandbag wings each side of the front. In plan a
// superellipse, round at the front and squarer at the back, over the ghost boxes of
// shared/beachhead/works.ts casemate(); its walls swept with bevelled edges, its roof a rounded lid.
// Large surfaces: TEX.CONCRETE. The gun on its pivot is the weapon's own model (not here): only its
// pedestal.
import { BUNKERS, CASEMATE } from '../../shared/beachhead/frame';
import { FLOORS, gy } from '../../shared/beachhead/ground';
import { along, GUN, WING, wingTop, wingsOf } from '../../shared/beachhead/works';
import type { Vec3 } from '../mesh';
import { rod } from '../shape/lathe';
import { skin } from '../shape/sweep';
import { pow } from '../shape/vec';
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

/** One casemate at (bx, bz) on its floor f: buried, its front a battered concrete mouth in the hill. */
const casemate = (o: number[], bx: number, bz: number, f: number) => {
  const { inside, wall, side, batter, bulge, apron, sill, slit, slitHalf, ceil, roof, visor } =
    CASEMATE;
  const { door, doorH } = CASEMATE;
  const paint = concrete(CONCRETE.casemate, f, 0.75, CONCRETE.panel);
  const [x0, x1, hz] = [bx + inside[0], bx + inside[1], inside[2]];
  // The side and back walls, as thick as their boxes, round from the door's jambs to the front.
  const mid = x1 + side / 2;
  for (const s of [1, -1]) {
    const r = side;
    const path: [number, number][] = [
      [mid, bz + (s * door) / 2],
      [mid, bz + s * (hz + side / 2 - r)],
    ];
    for (let k = 1; k <= 6; k++) {
      const t = (k / 6) * (Math.PI / 2);
      path.push([mid - r + r * Math.cos(t), bz + s * (hz + side / 2 - r + r * Math.sin(t))]);
    }
    path.push([x0 - wall + 0.2, bz + s * (hz + side / 2)]);
    band(o, s > 0 ? path : path.reverse(), side / 2, () => [f - 0.6, f + ceil], paint);
  }
  // The front: round in plan, battered, under the slit at the middle; its lip over the slit, the
  // bulge's low apron before it (the gun looks down over both).
  const xs = bx - 1.5;
  const xf = x0 - wall / 2;
  const front = loop(bz, mid, xs, xf, hz + 0.6, 1)
    .filter(([x]) => x < xs - 0.2)
    .sort((p, q) => q[1] - p[1]);
  const inSlit = ([, z]: [number, number]) => Math.abs(z - bz) < slitHalf;
  band(
    o,
    front,
    wall / 2,
    i => [f - 0.6, f + (inSlit(front[i]) ? sill : ceil)],
    paint,
    false,
    batter,
  );
  const lip = front.filter(([, z]) => Math.abs(z - bz) < slitHalf + 0.6);
  band(o, lip, wall / 2, () => [f + sill + slit, f + ceil + 0.05], paint, false, batter);
  const out = wall / 2 + bulge / 2;
  const apronLine = loop(bz, mid, xs - out, xf - out, hz + 0.6 + out, 1)
    .filter(([x, z]) => x < xs - 1 && Math.abs(z - bz) < 0.6 * hz + 0.6)
    .sort((p, q) => q[1] - p[1]);
  band(o, apronLine, bulge / 2, () => [f - 0.6, f + apron], paint, false, batter);
  // The lintel over the door.
  band(
    o,
    [
      [mid, bz - door / 2 - 0.4],
      [mid, bz + door / 2 + 0.4],
    ],
    side / 2,
    () => [f + doorH, f + ceil + 0.05],
    paint,
  );
  // The roof: a slab out to the walls' outer faces, its edge rounded, its top under sod, the berm's
  // grass grown over the earth thrown on it (two skins, so that no triangle mixes the concrete's
  // texture layer with the sod's flat colour); and its brow over the front, thin and following
  // the front's curve, so that it reads as the face's, not as a cap (the main session, 2026-12-19).
  const edge = loop(bz, x1 + side, xs, x0 - wall, hz + side, side);
  const lc = (x1 + side + x0 - wall) / 2;
  const lid = (k: number, y: number) =>
    edge.map(([x, z]): Vec3 => [lc + (x - lc) * k, y, bz + (z - bz) * k]);
  const [y0, y1] = [f + ceil, f + ceil + roof];
  skin(
    o,
    [[[lc, y0, bz]], lid(0.97, y0), lid(1, y0 + 0.12), lid(1, y1 - 0.18), lid(0.985, y1)],
    paint,
  );
  skin(o, [lid(0.985, y1), lid(0.7, y1 + 0.16), [[lc, y1 + 0.24, bz]]], flat(SOD));
  const brow = front
    .filter(([, z]) => Math.abs(z - bz) < hz + 0.4)
    .map(([x, z]): [number, number] => [x - (visor + wall / 2) / 2 - 0.05, z]);
  band(o, brow, (visor + wall / 2) / 2 + 0.05, () => [y1 - CASEMATE.brow, y1], paint);
  // The gun's pedestal in the slit: the gun itself is the weapon's model.
  const gx = x0 + GUN.back;
  rod(o, 1, [gx, f, bz], [gx, f + GUN.up - 0.15, bz], [1, 0, 0], 0.14, STEEL);
  // The lips, low concrete splayed out from the front's corners at the berm's grass foot.
  for (const [j, w] of wingsOf(bx, bz).entries()) {
    const pts = along(w, 0.5);
    const sz = j === 0 ? -1 : 1;
    band(
      o,
      pts,
      WING.half,
      i => [gy(pts[i][0], pts[i][1]) - 1, wingTop(pts[i][0], pts[i][1], sz)],
      paint,
      false,
      -sz * WING.batter,
    );
  }
};

/** Both casemates. */
export const casemates = (): number[] => {
  const o: number[] = [];
  BUNKERS.forEach(([bx, bz], k) => casemate(o, bx, bz, FLOORS[k]));
  return o;
};
