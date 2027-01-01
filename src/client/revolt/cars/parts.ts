// What hangs on a car and stands in it: wheels, lamps, grille, bumpers, seams, mirrors, doors, seats, the
// wheel, its underside. In the car's frame.
import type { Vec3 } from '../../mesh';
import { block, ring, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import type { Ink } from '../../yard/kit';
import { facet, rod, slab } from '../../yard/kit';
import type { Lines, Skin } from './body';

export interface Inks {
  body: Ink;
  trim: Ink;
  chrome: Ink;
  glass: Ink;
  dark: Ink;
  seat: Ink;
  head: Ink;
  tail: Ink;
  plate: Ink;
}

/** Both ends: lamps wrapped round the corners, the grille's slats, the bumpers' lips, the plates. */
export const ends = (c: Lines, k: Inks) => {
  for (const e of [-1, 1]) {
    // A van's tail stands straight up into its box: its lamps lower on it.
    const top = e < 0 ? c.nose : c.tail - (c.roof > 2 ? 0.16 : 0);
    /** On the end's skin, `x` across, `y` up, `o` off it. */
    const skin = (x: number, y: number, o: number): Vec3 => {
      // Where the plan reaches |x|, walking in from the end.
      const most = c.side(e * (c.h - 0.42), y) - 0.01;
      x = Math.sign(x) * Math.min(Math.abs(x), most);
      let [z, back] = [c.h, c.h - 0.5];
      if (c.side(e * z, y) < Math.abs(x)) {
        for (let i = 0; i < 16; i++) {
          const m = (z + back) / 2;
          [z, back] = c.side(e * m, y) < Math.abs(x) ? [m, back] : [z, m];
        }
      }
      const roll = Math.max(0, y - (c.deck(e * (c.h - 0.16)) - 0.15));
      // Off the skin along its plan's normal: straight out on the flat, round with the corner.
      const fall = z < c.h ? (c.side(e * (z - 0.02), y) - c.side(e * z, y)) / 0.02 : 1e3;
      const len = Math.hypot(1, fall);
      return [x + (Math.sign(x) * o) / len, y, e * (z + (o * fall) / len - roll * 0.25)];
    };
    const strip = (ink: Ink, x0: number, x1: number, y0: number, y1: number, o: number, n = 14) =>
      sheet(
        ink,
        n,
        2,
        (i, j) => {
          // Columns crowd to the outer end, where the corner turns.
          const turn = Math.sin((Math.PI / 2) * (x0 + x1 > 0 ? i / n : 1 - i / n));
          const even = Math.abs(x0 + x1) < 0.01;
          const q = even ? i / n : x0 + x1 > 0 ? turn : 1 - turn;
          const x = x0 + (x1 - x0) * q;
          const edge = i === 0 || i === n ? 0.004 : o;
          return skin(x, y0 + ((y1 - y0) * j) / 2, j === 1 ? edge : edge * 0.7);
        },
        { flip: e > 0 },
      );
    const w = c.half(e * (c.h - 0.3));
    for (const s of [-1, 1]) {
      const [a, b] = [s * (w - 0.06), s * (w - (e < 0 ? 0.42 : 0.36))];
      const [x0, x1] = [Math.min(a, b), Math.max(a, b)];
      strip(k.trim, x0 - 0.02, x1 + 0.02, top - 0.27, top - 0.08, 0.02);
      strip(e < 0 ? k.head : k.tail, x0, x1, top - 0.25, top - 0.1, 0.036);
      if (e < 0) {
        // Fog lamps in the bumper.
        strip(k.trim, s * (w - 0.28) - 0.1, s * (w - 0.28) + 0.1, 0.3, 0.4, 0.014, 4);
      }
    }
    if (e < 0) {
      strip(k.dark, -w + 0.48, w - 0.48, top - 0.27, top - 0.1, 0.008);
      for (let i = 0; i < 4; i++) {
        const y = top - 0.25 + i * 0.045;
        tube(
          k.chrome,
          [-1, -0.5, 0, 0.5, 1].map(t => skin(t * (w - 0.5), y, 0.02)),
          0.008,
          4,
        );
      }
      strip(k.dark, -w + 0.4, w - 0.4, 0.28, 0.4, 0.008);
    } else {
      tube(
        k.trim,
        [-1, -0.5, 0, 0.5, 1].map(t => skin(t * (w - 0.42), top - 0.18, 0.012)),
        0.01,
        4,
      );
      rod(k.chrome, [0.45, 0.24, c.h - 0.2], [0.45, 0.24, c.h + 0.02], 0.03, 8);
    }
    // The bumper's proud lip and the plate.
    const lip = (y: number, o: number, r: number) =>
      tube(
        k.trim,
        Array.from({ length: 13 }, (_, i) => skin(-w + 0.03 + ((2 * w - 0.06) * i) / 12, y, o)),
        r,
        5,
      );
    lip(0.3, 0.02, 0.022);
    lip(0.5, 0.016, 0.014);
    strip(k.plate, -0.26, 0.26, 0.42, 0.53, 0.016, 2);
  }
};

/** A line drawn on a side's skin, from one point (z, y) to the next. */
const seam = (c: Lines, k: Ink, s: number, at: readonly (readonly [number, number])[]) => {
  for (let i = 1; i < at.length; i++) {
    const [[z0, y0], [z1, y1]] = [at[i - 1], at[i]];
    const [dz, dy] = [z1 - z0, y1 - y0];
    const l = Math.hypot(dz, dy) || 1;
    const [oz, oy] = [(-dy / l) * 0.006, (dz / l) * 0.006];
    const p = (z: number, y: number): Vec3 => [s * (c.side(z, y) + 0.004), y, z];
    facet(
      k,
      [p(z0 + oz, y0 + oy), p(z1 + oz, y1 + oy), p(z1 - oz, y1 - oy), p(z0 - oz, y0 - oy)],
      [0, 0.5, 0],
    );
  }
};
/** A van's box: its two back doors, hinged at its corners, the sliding door's rail and the pressed panel on each side. */
export const box = (c: Lines, k: Inks, on: Skin) => {
  const line = (ink: Ink, r: number, o: number, at: readonly Vec3[]) =>
    tube(
      ink,
      at.map(([x, y, z]): Vec3 => [x + Math.sign(x) * o, y, z]),
      r,
      5,
    );
  const back = (x: number, y: number, o = 0.006): Vec3 => {
    const [, , z] = on('back', x, y);
    return [x, y, z + o];
  };
  const TOP = c.roof - 0.17;
  const LOW = 1.16;
  const rise = (x: number, a: number, b: number) =>
    Array.from({ length: 9 }, (_, i) => back(x, a + ((b - a) * i) / 8));
  const across = (y: number, a: number, b: number) =>
    Array.from({ length: 7 }, (_, i) => back(a + ((b - a) * i) / 6, y));
  tube(k.dark, rise(0, LOW, TOP), 0.01, 5);
  for (const s of [-1, 1]) {
    tube(k.dark, rise(s * 0.68, LOW, TOP), 0.008, 5);
    tube(k.dark, across(TOP, 0, s * 0.68), 0.008, 5);
    for (const y of [1.24, TOP - 0.14]) {
      tube(k.trim, across(y, s * 0.56, s * 0.72), 0.02, 6);
    }
  }
  tube(
    k.chrome,
    [back(0.07, 1.18, 0.01), back(0.07, 1.2, 0.04), back(0.07, 1.36, 0.04), back(0.07, 1.38, 0.01)],
    0.013,
    6,
  );
  for (const [face, s] of [
    ['left', -1],
    ['right', 1],
  ] as const) {
    const side = (z: number, y: number): Vec3 => {
      const p = on(face, z, y);
      return [Math.sign(p[0]) === s ? p[0] : -p[0], y, z];
    };
    const run = (y: number, a: number, b: number) =>
      Array.from({ length: 11 }, (_, i) => side(a + ((b - a) * i) / 10, y));
    const post = (z: number, a: number, b: number) =>
      Array.from({ length: 7 }, (_, i) => side(z, a + ((b - a) * i) / 6));
    line(k.dark, 0.009, 0.002, post(-0.3, 1.14, TOP - 0.1));
    line(k.dark, 0.009, 0.002, post(0.78, 1.14, TOP - 0.1));
    line(k.dark, 0.009, 0.002, run(TOP - 0.1, -0.3, 0.78));
    line(k.trim, 0.014, 0.006, run(1.14, 0.8, 2));
    // The panel pressed into the box behind it, its corners round.
    line(k.body, 0.016, 0.002, [
      ...run(1.28, 0.98, 2.0),
      ...post(2.06, 1.34, TOP - 0.28),
      ...run(TOP - 0.22, 2.0, 0.98),
      ...post(0.92, TOP - 0.28, 1.34),
      side(0.98, 1.28),
    ]);
  }
};

/** The doors' shut lines, their handles, a rubbing strip, the mirrors; none at a door that is open. */
export const sides = (c: Lines, k: Inks, open: (z: number, s: number) => boolean) => {
  for (const s of [-1, 1]) {
    const y1 = c.hood - 0.06;
    for (const [a, b] of c.doors) {
      if (open((a + b) / 2, s)) {
        continue;
      }
      const clear = (z: number) => Math.max(0.27, c.foot(z) + 0.02);
      seam(c, k.dark, s, [
        [a, y1],
        [a, clear(a)],
        [(a + b) / 2, 0.27],
        [b, clear(b)],
        [b, y1],
      ]);
      const [z, y] = [b - 0.16, c.hood - 0.19];
      const x = s * (c.side(z, y) + 0.018);
      tube(
        k.chrome,
        [
          [x - s * 0.02, y, z - 0.09],
          [x, y, z - 0.06],
          [x, y, z + 0.05],
          [x - s * 0.02, y, z + 0.08],
        ],
        0.011,
        5,
      );
    }
    seam(c, k.trim, s, [
      [c.axles[0] + c.wheel + 0.14, 0.46],
      [c.axles[1] - c.wheel - 0.14, 0.46],
    ]);
    const z = c.b0 + 0.42;
    const x = s * (c.half(z) - 0.06);
    rod(k.trim, [x, c.hood, z], [x + s * 0.12, c.hood + 0.07, z], 0.018, 5);
    const to = k.body.to;
    block(
      { ...k.body, to },
      [Math.min(x + s * 0.08, x + s * 0.27), c.hood + 0.03, z - 0.05],
      [Math.max(x + s * 0.08, x + s * 0.27), c.hood + 0.17, z + 0.06],
      0.05,
    );
  }
};

/** The cabin: its floor and inner walls, the dash and the steering wheel, two rows of seats with their heads. */
export const cabin = (c: Lines, k: Inks, rows: number, springs: boolean) => {
  const w = c.half(0) - 0.14;
  const [z0, z1] = [c.b0 + 0.1, c.b1 - 0.1];
  facet(
    k.dark,
    [
      [-w, 0.3, z0],
      [w, 0.3, z0],
      [w, 0.3, z1],
      [-w, 0.3, z1],
    ],
    [0, 0, 0],
  );
  for (const s of [-1, 1]) {
    for (const o of [s * 9, -s * 9]) {
      facet(
        k.dark,
        [
          [s * w, 0.3, z0],
          [s * w, c.hood - 0.06, z0],
          [s * w, c.hood - 0.06, z1],
          [s * w, 0.3, z1],
        ],
        [o, 0.5, 0],
      );
    }
  }
  for (const [z, o] of [
    [z0, -9],
    [z1, 9],
  ]) {
    facet(
      k.dark,
      [
        [-w, 0.3, z],
        [w, 0.3, z],
        [w, c.hood - 0.03, z],
        [-w, c.hood - 0.03, z],
      ],
      [0, 0.5, o],
    );
  }
  block(k.trim, [-w, c.hood - 0.28, z0], [w, c.hood + 0.02, z0 + 0.42], 0.1);
  const [sx, sz] = [-0.36, z0 + 0.58];
  const hoop = Array.from({ length: 15 }, (_, i): Vec3 => {
    const a = (2 * Math.PI * i) / 14;
    return [sx + 0.18 * Math.cos(a), c.hood - 0.02 + 0.165 * Math.sin(a), sz + 0.07 * Math.sin(a)];
  });
  tube(k.trim, hoop, 0.014, 5);
  rod(k.trim, [sx, c.hood - 0.02, sz], [sx, c.hood - 0.16, sz - 0.3], 0.02, 5);
  for (let i = 0; i < rows; i++) {
    const z = z0 + 0.95 + i * 0.92;
    for (const x of [-0.37, 0.37]) {
      const back = (y: number, o: number): Vec3 => [x, y, z + 0.42 + (y - 0.5) * 0.22 + o];
      if (springs) {
        // A burnt seat is its frame and its springs.
        for (const e of [-0.2, 0, 0.2]) {
          const p = (v: Vec3): Vec3 => [v[0] + e, v[1], v[2]];
          tube(
            k.trim,
            [
              p([x, 0.48, z - 0.12]),
              p([x, 0.46, z + 0.3]),
              p(back(0.6, 0)),
              p(back(c.hood + 0.22, 0)),
            ],
            0.012,
            4,
          );
        }
        for (let q = 0; q < 5; q++) {
          const v = back(0.6 + q * 0.13, 0);
          rod(k.trim, [v[0] - 0.21, v[1], v[2]], [v[0] + 0.21, v[1], v[2]], 0.009, 4);
        }
        continue;
      }
      block(k.seat, [x - 0.26, 0.32, z - 0.16], [x + 0.26, 0.54, z + 0.38], 0.08);
      sheet(
        k.seat,
        12,
        6,
        (a, b) => {
          // The backrest, a cushion round its frame.
          const t = (2 * Math.PI * a) / 12;
          const y = 0.5 + ((c.hood + 0.24 - 0.5) * b) / 6;
          const r = b === 6 ? 0.2 : b === 0 ? 0.9 : 1;
          const v = back(y, 0);
          return [
            v[0] + 0.25 * r * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.6,
            v[1],
            v[2] - 0.08 * r * Math.sin(t),
          ];
        },
        { flip: true },
      );
      const head = back(c.hood + 0.36, 0);
      block(
        k.seat,
        [x - 0.13, head[1] - 0.09, head[2] - 0.05],
        [x + 0.13, head[1] + 0.09, head[2] + 0.05],
        0.045,
      );
    }
  }
};

/** What one sees of a car on its side: the floor pan, its tunnel, the exhaust, the axles, the tank. */
export const under = (c: Lines, k: Inks) => {
  const w = c.half(0) - 0.1;
  const h = c.h - 0.12;
  facet(
    k.dark,
    [
      [-w, 0.24, -h],
      [w, 0.24, -h],
      [w, 0.24, h],
      [-w, 0.24, h],
    ],
    [0, 1, 0],
  );
  block(k.trim, [-0.13, 0.17, -h + 1.1], [0.13, 0.25, h - 0.9], 0.03);
  block(k.trim, [-0.36, 0.14, -h + 0.25], [0.3, 0.26, -h + 0.95], 0.06);
  block(k.trim, [-0.5, 0.14, h - 1.1], [0.5, 0.26, h - 0.72], 0.07);
  tube(
    k.chrome,
    [
      [0.1, 0.16, -h + 0.9],
      [0.16, 0.15, -0.3],
      [0.24, 0.15, 0.8],
      [0.46, 0.17, h - 0.5],
      [0.46, 0.2, h],
    ],
    0.032,
    7,
  );
  rod(k.chrome, [0.42, 0.17, h - 0.62], [0.42, 0.17, h - 0.16], 0.09, 9);
  for (const a of c.axles) {
    rod(k.trim, [-w, c.wheel, a], [w, c.wheel, a], 0.035, 7);
    for (const s of [-1, 1]) {
      slab(
        k.trim,
        [Math.min(s * 0.3, s * (w - 0.05)), 0.19, a - 0.05],
        [Math.max(s * 0.3, s * (w - 0.05)), 0.25, a + 0.05],
        0.02,
      );
    }
  }
};

/** A beacon or a box of light on the roof. */
export const sign = (k: Ink, x0: number, x1: number, y: number, z: number, h: number, d: number) =>
  swept(
    k,
    ring(0, 0, 1, 12).map(
      ([a, b, n, m]) =>
        [
          (x0 + x1) / 2 + (Math.sign(a) * Math.abs(a) ** 0.5 * (x1 - x0)) / 2,
          z + Math.sign(b) * Math.abs(b) ** 0.5 * d,
          n,
          m,
        ] as const,
    ),
    [
      [0, y],
      [0, y + h * 0.7],
      [-0.02, y + h * 0.95],
      [-0.05, y + h],
    ],
    true,
  );
