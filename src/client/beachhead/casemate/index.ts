// The landing's casemates (docs/ASSAULT.md "The bunkers and the laser machine guns"): round-fronted,
// dug into the slope of their spur, a wide slit under an overhanging visor facing the sea, a door
// at the back onto the passage up to the trench, low wings each side of the front. In plan a
// superellipse, round at the front and squarer at the back, over the ghost boxes of
// shared/beachhead/works.ts casemate(); its walls swept with bevelled edges, its roof a rounded lid.
// Concrete cast in boards (cast.ts, texture.ts), the embrasure stepped, steel round the slit and the
// door (fittings.ts; the user, 2027-01-01: "improve the rendering of the bunkers"). The gun on its
// pivot, and its mount bolted to the sill, are the weapon's own model (assault/gun/, not here).
import { BUNKERS, CASEMATE } from '../../../shared/beachhead/frame';
import { FLOORS, gy } from '../../../shared/beachhead/ground';
import { along, WING, wingTop, wingsOf } from '../../../shared/beachhead/works';
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import type { Vec3 } from '../../mesh';
import { skin, type Paint } from '../../shape/sweep';
import { pow } from '../../shape/vec';
import { band as swept } from '../band';
import { SOD } from '../data';
import { bury, cast } from './cast';
import { COVER, FOOTING, ROUND, STEPS, TUFTS } from './data';
import { fittings } from './fittings';

/** The front's roundness (a superellipse's exponent: 1 an ellipse, less squarer), and metres between two points of a straight. */
const [FRONT, STEP] = [0.75, 0.62];

/**
 * A plan round the middle line z = bz, as a closed loop of x, z from the back's middle toward +z: the
 * back straight at x `xb`, its corners rounded `rc`, the sides straight at ±`b` to x `xs`, the front a
 * half superellipse out to x `xf` at its middle.
 */
const loop = (bz: number, xb: number, xs: number, xf: number, b: number, rc: number) => {
  const half: [number, number][] = [];
  for (let z = 0; z < b - rc - 1e-6; z += STEP) {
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
    .slice(1, -1)
    .reverse()
    .map(([x, z]): [number, number] => [x, 2 * bz - z]);
  return [...half, ...other];
};

/** band.ts's band in the concrete's section. */
const band = (...[o, path, half, span, paint, closed, lean]: Parameters<typeof swept>) =>
  swept(o, path, half, span, paint, closed, lean, ROUND.cast);

/** What the casemate's pieces share: its place, and the line of its front `off` m out of the front wall's middle, from z0 to z1 from its own middle, as band() wants it. */
export interface Plan {
  bx: number;
  bz: number;
  f: number;
  front: (off: number, z0: number, z1: number) => [number, number][];
  /** How far the battered front stands further out at height y over the floor than at its top. */
  lean: (y: number) => number;
}

const planOf = (bx: number, bz: number, f: number): Plan => {
  const { inside, wall, batter, ceil } = CASEMATE;
  const xs = bx - 1.5;
  const deep = xs - (bx + inside[0] - wall / 2);
  const b = inside[2] + 0.6;
  return {
    bx,
    bz,
    f,
    lean: y => batter * (ceil - y),
    front: (off, z0, z1) => {
      const n = Math.max(Math.ceil((z1 - z0) / STEP), 1);
      // From +z to -z.
      return Array.from({ length: n + 1 }, (_, k) => {
        const z = z1 - ((z1 - z0) * k) / n;
        const s = Math.min(Math.abs(z) / (b + off), 1) ** (1 / FRONT);
        return [xs - (deep + off) * Math.sqrt(1 - s * s) ** FRONT, bz + z];
      });
    },
  };
};

/** The sand blown over the roof, out over the berm heaped against the walls: no edge between them. */
const cover = (o: number[], edge: [number, number][], c: [number, number], y1: number) => {
  const ring = (k: number): Vec3[] =>
    edge.map(([x, z]) => {
      const [dx, dz] = [x - c[0], z - c[1]];
      const l = Math.hypot(dx, dz);
      const reach = (v: number): [number, number] => [c[0] + dx * v, c[1] + dz * v];
      // Only where the berm is up to the roof: over the front and the door the concrete is bare.
      const [bx, bz] = reach(1 + (COVER.out + 0.3) / l);
      const berm = clamp((gy(bx, bz) - (y1 - 0.75)) / 0.4);
      const ragged = 0.06 + 0.3 * noise(x / 0.7, z / 0.7, 361);
      const rim = berm > 0.5 ? 1 + COVER.out / l : 1 - ragged / l;
      const [px, pz] = reach(k * rim);
      const lump = COVER.high * (noise(px / COVER.lump, pz / COVER.lump, 363) - 0.4);
      if (k === 1) {
        return [px, berm > 0.5 ? gy(px, pz) - 0.04 : y1 - 0.02, pz];
      }
      return [px, y1 + 0.05 + lump + 0.22 * (1 - k * k), pz];
    });
  const sand: Paint = ([x, , z]) => {
    const k = 0.78 + 0.4 * noise(x / 1.1, z / 1.1, 365);
    return [SOD[0] * k, SOD[1] * k, -1, SOD[2] * k];
  };
  skin(o, [...[1, 0.95, 0.85, 0.65, 0.4, 0.18].map(ring), [[c[0], y1 + 0.28, c[1]]]], sand);
};

/** One casemate at (bx, bz) on its floor f: buried, its front a battered concrete mouth in the hill. */
const casemate = (o: number[], bx: number, bz: number, f: number) => {
  const { inside, wall, side, batter, bulge, apron, sill, slit, slitHalf, ceil, roof, visor } =
    CASEMATE;
  const { door, doorH } = CASEMATE;
  const from = o.length;
  const paint: Paint = () => [0, 0, 0, 0];
  const plan = planOf(bx, bz, f);
  const { front, lean } = plan;
  const [x0, x1, hz] = [bx + inside[0], bx + inside[1], inside[2]];
  // The side and back walls, as thick as their boxes, round from the door's jambs to the front.
  const mid = x1 + side / 2;
  for (const s of [1, -1]) {
    const r = side;
    const turn: [number, number][] = [];
    for (let k = 0; k <= 6; k++) {
      const t = (k / 6) * (Math.PI / 2);
      turn.push([mid - r + r * Math.cos(t), bz + s * (hz + side / 2 - r + r * Math.sin(t))]);
    }
    const path = along(
      [[mid, bz + (s * door) / 2], ...turn, [x0 - wall + 0.2, bz + s * (hz + side / 2)]],
      STEP,
    );
    band(o, s > 0 ? path : path.reverse(), side / 2, () => [f - 0.6, f + ceil], paint);
  }
  // The front: round in plan, battered, under the slit at the middle; its lip over the slit, the
  // bulge's low apron before it (the gun looks down over both).
  const b = hz + 0.6;
  for (const [z0, z1, top] of [
    [-slitHalf, slitHalf, sill],
    [-b, -slitHalf, ceil],
    [slitHalf, b, ceil],
  ]) {
    // The sill set back under the slit: the gun's lowest aim grazes its edge.
    band(o, front(0, z0, z1), wall / 2, () => [f - 0.6, f + top], paint, false, batter);
  }
  const over = sill + slit;
  band(
    o,
    front(0, -slitHalf - 0.6, slitHalf + 0.6),
    wall / 2,
    () => [f + over, f + ceil + 0.05],
    paint,
    false,
    batter,
  );
  // The embrasure's steps, in and down from under the brow to the slit, outside its opening.
  for (const { out, up, side: past } of STEPS) {
    const top = ceil + 0.2;
    const at = (y: number) => wall / 2 - 0.1 + (out + 0.1) / 2 + lean(y);
    band(
      o,
      front(at(top), -slitHalf - past - 0.3, slitHalf + past + 0.3),
      (out + 0.1) / 2,
      () => [f + over + up, f + top],
      paint,
      false,
      batter,
    );
    for (const s of [-1, 1]) {
      const z = [s * (slitHalf + past), s * (b + 0.25)].sort((p, q) => p - q);
      band(
        o,
        front(at(top), z[0], z[1]),
        (out + 0.1) / 2,
        () => [f - 0.6, f + top],
        paint,
        false,
        batter,
      );
    }
  }
  band(
    o,
    front(wall / 2 + bulge / 2 + lean(ceil), -0.6 * hz - 0.6, 0.6 * hz + 0.6),
    bulge / 2,
    () => [f - 0.6, f + apron],
    paint,
    false,
    batter,
  );
  // The footing between the sill and the apron, out to the ground's edge: no bare sand before the slit.
  const foot = x0 - wall + FOOTING.in;
  band(
    o,
    along(
      [
        [foot, bz - b - 0.5],
        [foot, bz + b + 0.5],
      ],
      STEP,
    ),
    FOOTING.half,
    () => [f - 0.6, f + FOOTING.top],
    paint,
  );
  // The lintel over the door.
  band(
    o,
    along(
      [
        [mid, bz - door / 2 - 0.4],
        [mid, bz + door / 2 + 0.4],
      ],
      STEP,
    ),
    side / 2,
    () => [f + doorH, f + ceil + 0.05],
    paint,
  );
  // The roof: a slab out to the walls' outer faces, its edge rounded, its top under blown sand (two
  // skins, so that no triangle mixes the concrete's texture layer with the sand's flat colour); and its brow
  // over the front, thin and following the front's curve, so that it reads as the face's, not as a
  // cap (the main session, 2026-12-19).
  const edge = loop(bz, x1 + side, bx - 1.5, x0 - wall, hz + side, side);
  const lc = (x1 + side + x0 - wall) / 2;
  const lid = (k: number, y: number) =>
    edge.map(([x, z]): Vec3 => [lc + (x - lc) * k, y, bz + (z - bz) * k]);
  const [y0, y1] = [f + ceil, f + ceil + roof];
  skin(
    o,
    [
      [[lc, y0, bz]],
      lid(0.97, y0),
      lid(1, y0 + 0.12),
      lid(1, y1 - 0.18),
      lid(0.985, y1),
      lid(0.8, y1 + 0.01),
    ],
    paint,
  );
  const reach = edge.map(([x, z]) => [Math.hypot(x - lc, z - bz), Math.atan2(z - bz, x - lc)]);
  /** Whether (x, z) is well under the slab. */
  const onPlan = (x: number, z: number) => {
    const a = Math.atan2(z - bz, x - lc);
    const near = reach.reduce((p, q) => (Math.abs(q[1] - a) < Math.abs(p[1] - a) ? q : p));
    return Math.hypot(x - lc, z - bz) < near[0] - 0.35;
  };
  const brow = (visor + wall / 2) / 2 + 0.05;
  band(o, front(brow, -hz - 0.4, hz + 0.4), brow, () => [y1 - CASEMATE.brow, y1], paint);
  // The lips, low concrete splayed out from the front's corners at the berm's grass foot.
  for (const [j, w] of wingsOf(bx, bz).entries()) {
    const pts = along(w, STEP);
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
  bury(
    o,
    from,
    (x, y, z) =>
      y < gy(x, z) - 0.12 ||
      // In the slab, over the walls.
      (y > y0 + 0.02 && y < y1 - 0.2 && onPlan(x, z)),
  );
  cast(
    o,
    from,
    f,
    (x, y, z) => x > x0 - 0.05 && x < x1 + 0.05 && Math.abs(z - bz) < hz + 0.05 && y < y0 + 0.05,
  );
  cover(o, edge, [lc, bz], y1);
  fittings(o, plan);
};

/** Both casemates. */
export const casemates = (): number[] => {
  const o: number[] = [];
  BUNKERS.forEach(([bx, bz], k) => casemate(o, bx, bz, FLOORS[k]));
  return o;
};

/** The marram on the roofs' sand and round the walls' foot, x, y, z and seed: index.ts plants it with the dune's. */
export const bunkerTufts = (): [x: number, y: number, z: number, s: number][] =>
  BUNKERS.flatMap(([bx, bz], k) =>
    Array.from({ length: TUFTS }, (_, i): [number, number, number, number] => {
      const h = (c: number) => hash(i, c, 371 + k);
      const a = 2 * Math.PI * h(0);
      // Most of them along the roof's edge, over the line where its sand meets the berm's.
      const far = h(2) < 0.7 ? 0.88 + 0.2 * h(1) : 0.55 + 0.75 * Math.sqrt(h(1));
      const [x, z] = [bx + 1.1 + 5 * far * Math.cos(a), bz + 6 * far * Math.sin(a)];
      return [x, gy(x, z), z, 9700 + 100 * k + i];
    }).filter(([x, y, z]) => {
      // On the berm alone: none before the slit, in the passage nor on the floor under the roof.
      const d = Math.abs(z - bz);
      return y > FLOORS[k] + 2.2 && d > 3.2 && x > bx - 2.5;
    }),
  );
