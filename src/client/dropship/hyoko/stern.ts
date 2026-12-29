// The Hyoko ship's stern, the first of it a fighter sees up close: the wall round the bay's mouth, a slim white portal
// with a line of light, the ramp's rams. Nothing between the posts stands out past the hinge: the ramp shuts there.
import type { Vec3 } from '../../mesh';
import { paired, pipe, sternWall } from '../../caves/ship/kit';
import { bent } from '../../caves/ship/kit';
import { piece } from '../../emblem/emit';
import { BAY_H, RAMP_W, RAMP_Y, RAMP_Z } from '../../../shared/tactics/dropship/data';
import { BLACK, CYAN, CYAN_DEEP, FROST, INK, SLATE, SNOW, STEEL, STERN, THRUST } from './data';
import { stern as end } from './hull';
import { bar } from '../lathe';
import { box, drawn } from '../solid';
import type { Quad } from '../solid';
import { bay } from '../stern';
import { eye, flat, shell } from './shell';

const [HALF, TOP] = [RAMP_W / 2, RAMP_Y + BAY_H];
const BACK: Vec3 = [0, 0, 1];

export const stern = (out: number[], lod: number, paint: number[], open: boolean) => {
  const { at, z } = end();
  if (!lod) {
    piece(
      out,
      at.map(([x, y]) => [x, y, z]),
      BACK,
      SNOW,
    );
    const mouth: Vec3[] = [
      [-HALF, RAMP_Y, z + 0.02],
      [HALF, RAMP_Y, z + 0.02],
      [HALF, TOP, z + 0.02],
      [-HALF, TOP, z + 0.02],
    ];
    piece(out, mouth, BACK, BLACK);
    paired(out, o => {
      const { x, y, r } = THRUST;
      const jet: Vec3[] = [
        [x - r, 3.32, z + 0.03],
        [x + r, 3.32, z + 0.03],
        [x + r, y, z + 0.03],
        [x - r, y, z + 0.03],
      ];
      piece(o, jet, BACK, CYAN, -2);
    });
    return;
  }
  const fine = lod > 2;
  sternWall(out, at, z, [HALF, TOP], { rgb: INK });
  if (!open) {
    bay(out, z, { wall: FROST, floor: SLATE, dark: INK });
  }
  const { cut, seat } = STERN;
  const lintel = [
    [-cut[0], TOP],
    [cut[0], TOP],
    [cut[0], 3.32],
    [-cut[0], 3.32],
  ] as const;
  drawn(out, lintel, 'z', z - 0.02, seat, SNOW, { foot: 1, bevel: fine ? 0.02 : 0, but: [0] });
  paired(out, o => portal(o, lod, z, paint));
  // The sill and what is under it.
  box(out, [0, 0.89, z - 0.12], [1.42, 0.09, 0.17], SLATE, { bevel: fine ? 0.03 : 0 });
  if (fine) {
    details(out, z, paint);
  }
};

const portal = (o: number[], lod: number, z: number, paint: number[]) => {
  const { post, y, proud, seat, cut, ram } = STERN;
  const fine = lod > 2;
  const bevel = fine ? 0.03 : 0;
  const [cx, cy] = cut;
  // The mouth's cut corner, flush: the ramp comes to rest on it.
  const corner = [
    [cx, TOP],
    [HALF, cy],
    [HALF, 3.12],
    [cx, 3.32],
  ] as const;
  drawn(o, corner, 'z', z - 0.02, seat, FROST, { bevel: bevel / 2, foot: 0.95, but: [0] });
  const [x0, x1] = post;
  const foot = [
    [x0, y[0]],
    [x1, y[0]],
    [x1, y[1]],
    [x0, y[1]],
  ] as const;
  drawn(o, foot, 'z', z - 0.05, proud, SNOW, { bevel, but: [0], foot: 0.88 });
  const head = [
    [x0, y[1] + 0.025],
    [x1, y[1] + 0.025],
    [x0 + 0.04, 3.13],
    [x0, 3.13],
  ] as const;
  drawn(o, head, 'z', z - 0.05, proud - 0.03, SNOW, { bevel: bevel * 0.7, but: [0] });
  // The line of light down the post, to find the way in by.
  const line: Quad = [
    [x0 + 0.05, y[0] + 0.12, proud + 0.004],
    [x0 + 0.085, y[0] + 0.12, proud + 0.004],
    [x0 + 0.085, y[1] - 0.1, proud + 0.004],
    [x0 + 0.05, y[1] - 0.1, proud + 0.004],
  ];
  flat(o, line, [1.3, 1.5, 0], CYAN, -2);
  // The ramp's ram.
  const [a, b, c] = ram.y;
  const n = fine ? 12 : 6;
  bar(o, [ram.x, a, ram.z], [ram.x, b, ram.z], [ram.r[0], ram.r[0]], n, FROST, fine);
  bar(o, [ram.x, b, ram.z], [ram.x, c, ram.z], [ram.r[1], ram.r[1]], n, STEEL);
  // The shoulder's marker, painted.
  box(o, [1.64, 2.84, z + 0.04], [0.08, 0.11, 0.09], paint, { bevel: fine ? 0.02 : 0 });
  if (!fine) {
    return;
  }
  for (const h of [a, c]) {
    box(o, [ram.x - 0.02, h, z + 0.09], [0.11, 0.045, 0.13], SLATE, { bevel: 0.02 });
  }
  bar(o, [ram.x, b - 0.1, ram.z], [ram.x, b + 0.02, ram.z], [0.1, 0.095], 12, SLATE, true);
  // Seams across the post, its hatch, a handhold on its flank.
  for (const h of [1.42, 2.12]) {
    const q: Quad = [
      [x0 + 0.1, h, proud + 0.003],
      [x1 - 0.03, h, proud + 0.003],
      [x1 - 0.03, h + 0.014, proud + 0.003],
      [x0 + 0.1, h + 0.014, proud + 0.003],
    ];
    flat(o, q, [1.3, h, 0], SLATE);
  }
  bar(o, [x0 - 0.02, 1.62, z + 0.2], [x0 - 0.02, 2.2, z + 0.2], [0.018, 0.018], 6, STEEL, true);
};

const details = (out: number[], z: number, paint: number[]) => {
  const { post, proud, seat, ram } = STERN;
  // Over the mouth: a strip of status lights in its black window, a stroke of paint each side.
  const over = (x0: number, x1: number, y0: number, y1: number, d: number): Quad => [
    [x0, y0, seat + d],
    [x1, y0, seat + d],
    [x1, y1, seat + d],
    [x0, y1, seat + d],
  ];
  const from: Vec3 = [0, 3.1, 0];
  flat(out, over(-0.34, 0.34, 3.13, 3.22, 0.003), from, BLACK);
  for (let k = 0; k < 7; k++) {
    const x = -0.27 + 0.09 * k;
    flat(out, over(x - 0.028, x + 0.028, 3.155, 3.195, 0.007), from, k > 4 ? CYAN_DEEP : CYAN, -2);
  }
  paired(out, o => {
    flat(o, over(0.42, 0.82, 3.155, 3.195, 0.003), from, paint);
    // A cable from the hull to the ram, close to the wall.
    const way: Vec3[] = [
      [1.52, 2.35, z],
      [ram.x + 0.04, 2.2, z + 0.13],
      [ram.x + 0.08, 1.7, z + 0.2],
      [ram.x + 0.03, 1.2, z + 0.18],
    ];
    pipe(o, bent(way, 3), 0.018, 5, { rgb: INK });
    // The hinge's knuckles; low lights that look at the ground.
    for (const x of [0.35, 0.98]) {
      bar(
        o,
        [x - 0.1, 0.93, RAMP_Z - 0.04],
        [x + 0.1, 0.93, RAMP_Z - 0.04],
        [0.075, 0.075],
        10,
        FROST,
        true,
      );
    }
    eye(o, [1.2, 0.89, z + 0.052], BACK, 0.045, 8);
    // Between the thruster and the hull's edge, a small shell.
    const cheek: Quad = [
      [0.99, 3.33, z - 0.45],
      [1.32, 2.99, z - 0.45],
      [1.32, 2.99, z - 0.02],
      [0.99, 3.33, z - 0.02],
    ];
    shell(o, cheek, SNOW, { from: [0.8, 2.6, z], t: 0.16, lod: 3, seed: 491 });
  });
  bar(out, [-1.2, 0.93, RAMP_Z - 0.04], [1.2, 0.93, RAMP_Z - 0.04], [0.045, 0.045], 8, STEEL);
  // The ramp's panel on the right post: its screen, two keys.
  const x = post[0] + 0.15;
  box(out, [x, 1.66, proud + 0.02], [0.065, 0.1, 0.03], SLATE, { bevel: 0.018 });
  box(out, [x, 1.695, proud + 0.052], [0.045, 0.04, 0.004], CYAN_DEEP, { l: -2, foot: 1 });
  for (const [k, d] of [-0.025, 0.025].entries()) {
    box(out, [x + d, 1.61, proud + 0.054], [0.015, 0.015, 0.006], k ? paint : SNOW, { foot: 1 });
  }
};
