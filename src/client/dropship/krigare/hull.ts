// The Krigare ship's hull: its black shell, the slabs lapped along it, the skull with its glowing eyes, the ram's two
// jaws past its nose, the vents between its legs.
import type { Vec3 } from '../../mesh';
import { paired, pipe } from '../../caves/ship/kit';
import { facets } from '../../shape/sweep';
import { lerp } from '../../shape/vec';
import {
  BLACK,
  BRASS,
  EMBER,
  EMBER_DEEP,
  EYES,
  GUN,
  HULL,
  IRON,
  JAW,
  RAKED,
  RUST,
  SHELL,
  SLABS,
  STEEL,
  VENTS,
  WORNED,
} from './data';
import { bar } from '../lathe';
import { box, drawn, facing, onQuad, partOf, plateOn, wedge } from '../solid';
import type { Quad } from '../solid';
import { stations } from '../stations';
import { slab } from './slab';
import { along } from '../../shape/vec';
import { piece } from '../../emblem/emit';

const { outline, faceOf } = stations(HULL);
const ROOF = 3;

/** The hull's rear end: its outline (x, y) and its z. */
export const stern = () => ({ at: outline(0), z: HULL[0][0] });

const outside = (q: Quad): Vec3 => [0, 2, (q[0][2] + q[1][2]) / 2];

export const hull = (out: number[], lod: number, paint: number[]) => {
  // From afar without its neck.
  const seen = HULL.map((_, k) => k).filter(k => lod || k !== 2);
  const rings = seen.map(k => outline(k).map(([x, y]): Vec3 => [x, y, HULL[k][0]]));
  const nose = HULL[HULL.length - 1];
  const under = rings[0].length - 1;
  facets(out, [...rings, [[0, 1.6, nose[0] - 0.03]]], (_, k) =>
    SHELL.map(c => c * (k === under ? 0.7 : lod ? 1 : 1.6)),
  );
  const coat = { iron: IRON, worn: WORNED, rust: RUST, gun: GUN, paint };
  if (!lod) {
    // From afar: the eyes, the painted skull, the jaws.
    paired(out, o => {
      eye(o, 0);
      jaw(o, 0);
      const q = partOf(faceOf(2, 2), [0, 0.24], [0, 1]).map(([x, y, z]): Vec3 => [x, y + 0.1, z]);
      piece(o, q, facing(q as unknown as Quad, [0, 2, q[0][2]]), paint);
    });
    const q = partOf(faceOf(2, ROOF), [-0.3, 0.97], [0, 1]);
    piece(
      out,
      q.map(([x, y, z]): Vec3 => [x, y + 0.1, z]),
      [0, 1, 0],
      paint,
    );
    return;
  }
  paired(out, o => {
    SLABS.forEach((p, n) => {
      const q = partOf(faceOf(p.k, p.i), p.u, p.w);
      slab(o, q, p.lift, coat[p.coat], { from: outside(q), lod, seed: 7 * n + 3 });
    });
    RAKED.forEach(({ u, w, lift }, n) => {
      const q = partOf(faceOf(2, ROOF), u, w);
      slab(o, q, lift, paint, { from: outside(q), lod, seed: 171 + n });
    });
    eye(o, lod);
    jaw(o, lod);
    vents(o, lod);
    if (lod > 2) {
      details(o);
    }
  });
  if (lod > 2) {
    snout(out);
    belly(out);
  }
};

/** An eye: the slit's glow in its black socket, bars across it. */
const eye = (o: number[], lod: number) => {
  const q = faceOf(2, 2);
  const at = partOf(q, EYES.u, EYES.w);
  const n = facing(q, outside(q));
  const off = (p: Quad, d: number) => p.map(v => along(v, n, d)) as unknown as Quad;
  piece(o, [...off(at, lod ? 0.03 : 0.08)], n, EMBER, -2);
  if (!lod) {
    return;
  }
  if (lod < 3) {
    return;
  }
  // The heavy lid under it and its corner; the bars.
  const lid = partOf(q, [0.26, 0.97], [0.06, 0.24]);
  slab(o, lid, [0.09, 0.09], IRON, { from: outside(q), lod, seed: 181, rivets: 0.22 });
  for (let k = 1; k <= EYES.bars; k++) {
    const u = lerp(EYES.u[0], EYES.u[1], k / (EYES.bars + 1));
    const b = partOf(q, [u - 0.012, u + 0.012], [EYES.w[0] - 0.02, EYES.w[1] + 0.1]);
    wedge(o, off(b, 0.02), off(b, 0.075), BLACK, { but: [0], foot: 1 });
  }
  const end = partOf(q, [0.9, 0.97], [0.2, 0.8]);
  wedge(o, off(end, -0.02), off(end, 0.1), GUN, { but: [0], bevel: 0.02 });
};

const jaw = (o: number[], lod: number) => {
  const { x, back, fore, tip, tipX } = JAW;
  const bevel = lod > 2 ? 0.05 : 0;
  drawn(o, back, 'x', ...x, GUN, { bevel, but: lod ? [3] : [0, 3, 5] });
  if (lod) {
    drawn(o, fore, 'x', ...x, IRON, { bevel, but: [3, 5] });
  }
  drawn(o, lod ? tip : [[-4.88, 0.87], ...tip.slice(1, 3), [-4.88, 1.73]], 'x', ...tipX, STEEL, {
    bevel: bevel * 0.8,
    worn: 1.2,
    but: lod ? [5] : [0, 5],
  });
  if (!lod) {
    return;
  }
  // The struts that hold it on the skull.
  box(o, [1.0, 1.35, -4.85], [0.24, 0.17, 0.24], SHELL, { but: [3, 5] });
  if (lod < 3) {
    return;
  }
  const face = (at: readonly (readonly [number, number])[], s: number): Quad =>
    at.map(([z, y]): Vec3 => [s, y, z]) as unknown as Quad;
  // Its outer armour, the ram that drives it, teeth cut in the inner edge.
  const plate = partOf(face(back, x[1]), [0.42, 0.95], [0.12, 0.84]);
  plateOn(o, plate, IRON, { from: [0, 1.4, -4], t: 0.05, lod, seed: 191, wear: 0.6, rivets: 0.24 });
  const side = partOf(face(fore, x[1]), [0.08, 0.92], [0.12, 0.88]);
  plateOn(o, side, RUST, { from: [0, 1.4, -5], t: 0.035, lod, seed: 192, wear: 0.6, rivets: 0.24 });
  bar(o, [1.3, 2.12, -3.2], [1.3, 1.94, -4.2], [0.085, 0.085], 8, GUN, true);
  bar(o, [1.3, 1.94, -4.2], [1.3, 1.78, -5.05], [0.045, 0.045], 6, STEEL);
  box(o, [1.3, 1.79, -5.08], [0.09, 0.08, 0.1], IRON, { bevel: 0.02 });
  for (const [k, z] of [-5.0, -5.28, -5.56].entries()) {
    const h = 0.11 - 0.015 * k;
    const foot: Quad = [
      [1.02, 1.3, z + 0.1],
      [1.02, 1.55, z + 0.1],
      [1.02, 1.55, z - 0.1],
      [1.02, 1.3, z - 0.1],
    ].map(([, y, d]): Vec3 => [x[0] + 0.01, y, d]) as unknown as Quad;
    const head = foot.map(([a, y, d]): Vec3 => [a - h, lerp(y, 1.42, 0.7), lerp(d, z, 0.7)]);
    wedge(o, foot, head as unknown as Quad, STEEL, { but: [0] });
  }
  // Two bolts through the tip.
  for (const y of [1.28, 1.58]) {
    bar(o, [tipX[1], y, -5.95], [tipX[1] + 0.035, y, -5.95], [0.06, 0.06], 6, BLACK, true);
  }
};

/** The vents: ember behind slanted louvres, between two rails. */
const vents = (o: number[], lod: number) => {
  const { x, y, half, n } = VENTS;
  const [mid, high] = [(y[0] + y[1]) / 2, (y[1] - y[0]) / 2];
  const fine = lod > 2;
  const deep = x[1] - 0.09;
  const glow: Vec3[] = [
    [deep, y[0], half],
    [deep, y[0], -half],
    [deep, y[1], -half],
    [deep, y[1], half],
  ];
  piece(o, glow, [1, 0, 0], EMBER_DEEP, -2);
  for (const h of y) {
    const bevel = fine ? 0.03 : 0;
    const at: Vec3 = [(x[0] + x[1]) / 2 + 0.02, h, 0];
    box(o, at, [(x[1] - x[0]) / 2 + 0.03, 0.075, half + 0.05], IRON, {
      bevel,
      but: [5],
      worn: 1.4,
    });
  }
  const step = (2 * half) / n;
  for (let k = 0; k <= n; k++) {
    if (!fine && k % 2) {
      continue;
    }
    // Slanted aft: from ahead they shut the glow, from behind they show it.
    const z = -half + k * step;
    const side = (d: number, w: number): Quad => [
      [d, mid - high + 0.05, w + 0.075],
      [d, mid - high + 0.05, w - 0.075],
      [d, mid + high - 0.05, w - 0.075],
      [d, mid + high - 0.05, w + 0.075],
    ];
    wedge(o, side(deep, z - 0.05), side(x[1] + 0.05, z + 0.06), BLACK, { but: [0, 2, 4] });
  }
};

/** Between the slabs: a conduit along the shoulder, the pipes by the stern, a hatch's wheel. */
const details = (o: number[]) => {
  const line: Vec3[] = [
    [1.74, 2.44, 0.95],
    [1.8, 2.5, 0.7],
    [1.8, 2.5, -0.9],
    [1.74, 2.44, -1.15],
  ];
  pipe(o, line, 0.035, 5, { rgb: BRASS });
  for (const z of [0.5, -0.15, -0.7]) {
    box(o, [1.8, 2.5, z], [0.045, 0.055, 0.03], BLACK);
  }
  // Weld beads down the neck's joint, between the skull and the hull.
  const q = faceOf(1, 1);
  bar(o, onQuad(q, 0, 0.02), onQuad(q, 0, 0.98), [0.03, 0.03], 4, STEEL);
  // The hatch on the rear flank: its wheel on its hub.
  const [x, y, z] = [1.84, 2.08, 3.12];
  const wheel = Array.from({ length: 9 }, (_, i): Vec3 => {
    const a = (i / 8) * 2 * Math.PI;
    return [x, y + 0.14 * Math.cos(a), z + 0.14 * Math.sin(a)];
  });
  pipe(o, wheel, 0.02, 4, { rgb: STEEL });
  bar(o, [x - 0.1, y, z], [x + 0.03, y, z], [0.045, 0.035], 6, BLACK, true);
  bar(o, [x, y - 0.14, z], [x, y + 0.14, z], [0.015, 0.015], 4, STEEL);
};

/** Between the jaws: the snout's grille, black, its slats worn; a lamp each side. */
const snout = (out: number[]) => {
  const z = HULL[HULL.length - 1][0];
  box(out, [0, 1.56, z - 0.03], [0.34, 0.24, 0.09], GUN, { bevel: 0.04 });
  box(out, [0, 1.56, z - 0.115], [0.26, 0.17, 0.02], BLACK, { foot: 1 });
  for (const y of [1.46, 1.56, 1.66]) {
    box(out, [0, y, z - 0.14], [0.26, 0.014, 0.03], IRON, { but: [2] });
  }
  paired(out, o => {
    box(o, [0.5, 1.66, z + 0.22], [0.09, 0.07, 0.12], IRON, { bevel: 0.02 });
    box(o, [0.5, 1.66, z + 0.1], [0.06, 0.045, 0.02], EMBER, { l: -2, foot: 1 });
  });
};

/** Its belly, seen from under as it lands: thick plates, a keel between the tucked claws, its reactor's drain aglow. */
const belly = (out: number[]) => {
  const y = HULL[0][2];
  for (const [k, [a, b]] of [
    [4.1, 2.62],
    [1.22, 0.06],
    [-0.06, -1.22],
  ].entries()) {
    const rgb = k % 2 ? GUN : IRON;
    box(out, [0, y - 0.03, (a + b) / 2], [1.14, 0.03, (a - b) / 2], rgb, { but: [1], foot: 1 });
  }
  box(out, [0, y - 0.05, 0.6], [0.24, 0.06, 3.4], BLACK, { but: [1], foot: 1 });
  for (const z of [0.64, -0.64]) {
    paired(out, o =>
      box(o, [0.68, y - 0.062, z], [0.24, 0.012, 0.12], EMBER_DEEP, { l: -2, foot: 1 }),
    );
  }
};
