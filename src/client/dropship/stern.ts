// The dropship's stern, the first of it a fighter sees up close: the wall round the bay's mouth, its armoured portal,
// the ramp's rams, the hood and its lamps over it. Nothing between the posts stands out past the hinge under the
// hood: the ramp shuts there, and swings through all that is under RAMP_L from its hinge.
import type { Vec3 } from '../mesh';
import { paired, pipe, sternWall } from '../caves/ship/kit';
import { piece } from '../emblem/emit';
import { BAY_H, RAMP_W, RAMP_Y, RAMP_Z } from '../../shared/tactics/dropship/data';
import {
  AMBER,
  BRIGHT,
  DARK,
  FRAME,
  HIDE,
  IRON,
  LAMP,
  PALE,
  PLATE,
  PORTAL,
  SIGN,
  TAIL,
} from './data';
import { stern as end } from './hull';
import { bar } from './lathe';
import { box, drawn, plateOn } from './solid';
import type { Quad } from './solid';

const [HALF, TOP] = [RAMP_W / 2, RAMP_Y + BAY_H];

/** The stern; `open`, whoever builds the inside puts it in the mouth, else a dim bay a little way in. */
export const stern = (out: number[], lod: number, open: boolean) => {
  const { at, z } = end();
  if (!lod) {
    piece(
      out,
      at.map(([x, y]) => [x, y, z]),
      [0, 0, 1],
      FRAME,
    );
    const mouth: Vec3[] = [
      [-HALF, RAMP_Y, z + 0.02],
      [HALF, RAMP_Y, z + 0.02],
      [HALF, TOP, z + 0.02],
      [-HALF, TOP, z + 0.02],
    ];
    piece(out, mouth, [0, 0, 1], DARK);
    return;
  }
  sternWall(out, at, z, [HALF, TOP], { rgb: HIDE });
  if (!open) {
    bay(out, z);
  }
  portal(out, lod, z);
  hood(out, lod);
  if (lod > 2) {
    details(out, z);
  }
};

const portal = (out: number[], lod: number, z: number) => {
  const { post, proud, y, cut, seat, ram, beacon } = PORTAL;
  const fine = lod > 2;
  const bevel = fine ? 0.03 : 0;
  // The lintel and the mouth's cut corners, flush: the ramp comes to rest on them.
  const [cx, cy] = cut;
  const lintel = [
    [-cx, TOP],
    [cx, TOP],
    [cx, 3.34],
    [-cx, 3.34],
  ] as const;
  drawn(out, lintel, 'z', z - 0.02, seat, FRAME, { bevel: bevel / 2, foot: 0.9, but: [0] });
  paired(out, o => {
    const corner = [
      [cx, TOP],
      [HALF, cy],
      [HALF, 3.24],
      [cx, 3.34],
    ] as const;
    drawn(o, corner, 'z', z - 0.02, seat, PLATE, { bevel: bevel / 2, foot: 0.9, but: [0] });
    // A post: its thick foot, its head leaning in with the shoulder.
    const [x0, x1] = post;
    const foot = [
      [x0, y[0]],
      [x1, y[0]],
      [x1, y[1] - 0.12],
      [x1 - 0.08, y[1]],
      [x0, y[1]],
    ] as const;
    drawn(o, foot, 'z', z - 0.05, proud, PLATE, { bevel, but: [0] });
    const head = [
      [x0, y[1] + 0.02],
      [x1 - 0.09, y[1] + 0.02],
      [x0 + 0.06, 3.22],
      [x0, 3.22],
    ] as const;
    drawn(o, head, 'z', z - 0.05, proud - 0.05, FRAME, { bevel: bevel * 0.7, but: [0] });
    // The ramp's ram: its cylinder, its bright rod, the brackets it hangs on.
    const [a, b, c] = ram.y;
    const at = (h: number): Vec3 => [ram.x, h, ram.z];
    const sides = fine ? 12 : 6;
    bar(o, at(a), at(b), [ram.r[0], ram.r[0]], sides, IRON, fine);
    bar(o, at(b), at(c), [ram.r[1], ram.r[1]], sides, BRIGHT);
    for (const h of fine ? [a, c] : []) {
      box(o, [ram.x, h, z + 0.09], [0.1, 0.05, 0.13], FRAME, { bevel: fine ? 0.02 : 0 });
    }
    // The amber beacon on its bracket.
    const [bx, by, bz] = beacon;
    box(o, [bx - 0.08, by - 0.09, z + 0.05], [0.17, 0.03, 0.12], FRAME);
    box(o, [bx, by, bz], [0.07, 0.065, 0.065], AMBER, { l: -2, foot: 1 });
    // The hull's rear lamp, low.
    box(o, [1.56, 0.86, z - 0.02], [0.09, 0.05, 0.05], TAIL, { l: -2, foot: 1 });
  });
  // The bumper under the sill, the hinge's tube.
  box(out, [0, 0.88, z - 0.17], [1.42, 0.1, 0.16], IRON, { bevel: fine ? 0.03 : 0, worn: 1.6 });
  if (fine) {
    bar(out, [-1.22, 0.95, RAMP_Z - 0.03], [1.22, 0.95, RAMP_Z - 0.03], [0.06, 0.06], 8, IRON);
  }
};

const hood = (out: number[], lod: number) => {
  const { hood: at, hoodW: w } = PORTAL;
  const fine = lod > 2;
  drawn(out, at, 'x', -w, w, FRAME, { bevel: fine ? 0.03 : 0, but: [6] });
  const back = at[3][0];
  // Its two lamps, set in its face.
  paired(out, o => {
    box(o, [0.62, 3.61, back], [0.15, 0.05, 0.02], IRON, { foot: 1 });
    box(o, [0.62, 3.61, back + 0.015], [0.12, 0.032, 0.02], LAMP, { l: -2, foot: 1 });
  });
  const top: Quad = [
    [-w + 0.08, at[5][1], at[5][0] + 0.05],
    [w - 0.08, at[5][1], at[5][0] + 0.05],
    [w - 0.08, at[4][1], at[4][0] - 0.05],
    [-w + 0.08, at[4][1], at[4][0] - 0.05],
  ];
  plateOn(out, top, PALE, { from: [0, 3, 4.6], t: 0.03, lod, seed: 201, wear: 1, rivets: 0.24 });
};

const details = (out: number[], z: number) => {
  const { post, proud, y, seat } = PORTAL;
  // The sign on the lintel: stripes in black.
  const band = (x0: number, x1: number, lean: number, d: number): Vec3[] => [
    [x0, 3.09, seat + d],
    [x1, 3.09, seat + d],
    [x1 + lean, 3.21, seat + d],
    [x0 + lean, 3.21, seat + d],
  ];
  piece(out, band(-0.86, 0.86, 0, 0.002), [0, 0, 1], DARK);
  for (let k = 0; k < 8; k++) {
    const x = -0.84 + k * 0.205;
    piece(out, band(x, x + 0.1, 0.09, 0.005), [0, 0, 1], SIGN);
  }
  paired(out, o => {
    const [x0, x1] = post;
    const m = (x0 + x1) / 2;
    // The post's worn plates, a handrail between them.
    for (const [k, [a, b]] of [
      [y[0] + 0.08, 1.52],
      [1.58, y[1] - 0.2],
    ].entries()) {
      const q: Quad = [
        [x0 + 0.035, a, proud],
        [x1 - 0.035, a, proud],
        [x1 - 0.035, b, proud],
        [x0 + 0.035, b, proud],
      ];
      const look = { from: [m, a, 4] as Vec3, t: 0.022, lod: 3, seed: 211 + k };
      plateOn(o, q, PALE, { ...look, wear: 1, rivets: 0.13 });
    }
    const rail: Vec3[] = [
      [m, 1.66, proud],
      [m, 1.7, proud + 0.09],
      [m, 2.26, proud + 0.09],
      [m, 2.3, proud],
    ];
    pipe(o, rail, 0.022, 4, { rgb: SIGN });
    // Hoses down to the ram, and one up under the hood.
    for (const [k, x] of [1.53, 1.69].entries()) {
      const way: Vec3[] = [
        [x, 2.5 - 0.3 * k, z],
        [x, 2.44 - 0.3 * k, z + 0.1],
        [x + 0.01, 1.8, z + 0.13],
        [x, 1.3, z + 0.12],
        [ram(k), 1.12, z + 0.16],
      ];
      pipe(o, way, 0.022, 4, { rgb: k ? IRON : DARK });
    }
    pipe(
      o,
      [
        [1.34, 3.1, proud - 0.05],
        [1.33, 3.24, proud - 0.02],
        [1.2, 3.52, proud - 0.04],
        [0.9, 3.6, proud],
      ],
      0.03,
      5,
      { rgb: IRON },
    );
    // A tow ring under the bumper, the knuckles of the hinge.
    box(o, [0.85, 0.83, z + 0.0], [0.06, 0.07, 0.05], SIGN, { bevel: 0.015 });
    for (const x of [0.35, 1.02]) {
      box(o, [x, 0.94, RAMP_Z - 0.04], [0.09, 0.075, 0.06], FRAME, { bevel: 0.02 });
    }
  });
  // The control box by the right post: a lit screen, two keys.
  box(out, [post[0] + 0.115, 1.55, proud + 0.05], [0.085, 0.09, 0.045], IRON, { bevel: 0.015 });
  box(out, [post[0] + 0.115, 1.575, proud + 0.096], [0.055, 0.035, 0.004], [0.3, 1.2, 0.55], {
    l: -2,
    foot: 1,
  });
  box(out, [post[0] + 0.09, 1.5, proud + 0.096], [0.018, 0.014, 0.006], TAIL, { l: -2, foot: 1 });
};
const ram = (k: number) => PORTAL.ram.x + (k ? 0.06 : -0.06);

/** The bay as the tactics show it: its walls going dark a little way in, a lamp at its end. */
export const bay = (
  out: number[],
  z: number,
  { wall, floor, dark } = { wall: HIDE, floor: FRAME, dark: DARK },
) => {
  const end = z - 1.6;
  const at: [number, number][] = [
    [HALF, RAMP_Y + 0.03],
    [HALF, 2.55],
    [0.95, TOP - 0.03],
    [-0.95, TOP - 0.03],
    [-HALF, 2.55],
    [-HALF, RAMP_Y + 0.03],
  ];
  at.forEach(([x, y], i) => {
    const [u, v] = at[(i + 1) % at.length];
    const l = Math.hypot(u - x, v - y);
    const q: Vec3[] = [
      [x, y, z],
      [u, v, z],
      [u, v, end],
      [x, y, end],
    ];
    piece(out, q, [-(v - y) / l, (u - x) / l, 0], i === 5 ? floor : wall);
  });
  piece(
    out,
    at.map(([x, y]) => [x, y, end]),
    [0, 0, 1],
    dark,
  );
  box(out, [0, 2.86, z - 0.8], [0.12, 0.03, 0.3], [1.5, 0.5, 0.36], { l: -2, foot: 1 });
};
