// The dressing of the palace's plain blocks, so that none reads as a bare box from the floor: steel
// ribs and a plinth band on the bunker's outer faces, a red panel under gold trims on the guards'
// rostrums, and pilasters with a gold cornice along the galleries' faces. Each lies flush or a few
// centimetres proud of its brush: drawn only.
import { BUNKER, COVER, GALLERY, ROSTRUM } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { box } from '../shape/solid';
import { C } from './data';
import { texWall } from '../shape/textured';

/** How far a rib or a panel stands out of its brush's face. */
const PROUD = 0.06;

/** The bunker: ribs up its front and its sides, a dark plinth band round its foot. */
const bunker = (out: number[]) => {
  const { half, front, back, wall: top, slit, pier, door } = BUNKER;
  const f = front;
  // The front's ribs on the piers and the wall under and over the slit.
  for (const x of [-7.4, -6.2, 6.2, 7.4]) {
    box(out, [x - 0.12, 0, f], [x + 0.12, top, f + PROUD], C.iron);
  }
  for (let x = -pier + 1; x <= pier - 1; x += 1.5) {
    box(out, [x - 0.1, 0.12, f], [x + 0.1, slit[0] - 0.14, f + PROUD], C.iron);
  }
  box(out, [-half, 0, f], [half, 0.3, f + PROUD + 0.02], C.iron);
  for (const s of [1, -1]) {
    const x = s * half;
    const out0 = Math.min(x, x + s * PROUD);
    const out1 = Math.max(x, x + s * PROUD);
    for (const z of [front - 1.5, front - 3, door[1] + 0.6, back + 0.4]) {
      box(out, [out0, 0, z - 0.12], [out1, top, z + 0.12], C.iron);
    }
    box(
      out,
      [Math.min(x, x + s * (PROUD + 0.02)), 0, back],
      [Math.max(x, x + s * (PROUD + 0.02)), 0.3, front],
      C.iron,
    );
  }
};

/** A guards' rostrum (east, `s` 1; west -1): a red panel on each open face, gold along its top edges. */
const rostrum = (out: number[], s: number, red: number) => {
  const { x, w, z, d, top } = ROSTRUM;
  const [xa, xb] = [s * x, s * (x + w)];
  const [x0, x1] = [Math.min(xa, xb), Math.max(xa, xb)];
  const e = 0.02;
  const faces: [[number, number], [number, number], Vec3][] = [
    [
      [x0 + 0.3, z + d + e],
      [x1 - 0.3, z + d + e],
      [0, 0, 1],
    ],
    [
      [x0 + 0.3, z - e],
      [x1 - 0.3, z - e],
      [0, 0, -1],
    ],
    [
      [x0 - e, z + 0.3],
      [x0 - e, z + d - 0.3],
      [-1, 0, 0],
    ],
    [
      [x1 + e, z + 0.3],
      [x1 + e, z + d - 0.3],
      [1, 0, 0],
    ],
  ];
  for (const [a, b, n] of faces) {
    texWall(out, a, b, 0.4, top - 0.4, n, TEX.PAINT, red);
  }
  box(out, [x0 - 0.04, top - 0.1, z - 0.04], [x1 + 0.04, top + 0.02, z + 0.06], C.gold);
  box(out, [x0 - 0.04, top - 0.1, z + d - 0.06], [x1 + 0.04, top + 0.02, z + d + 0.04], C.gold);
  box(out, [x0 - 0.04, top - 0.1, z], [x0 + 0.06, top + 0.02, z + d], C.gold);
  box(out, [x1 - 0.06, top - 0.1, z], [x1 + 0.04, top + 0.02, z + d], C.gold);
  box(out, [x0 - 0.03, 0, z - 0.03], [x1 + 0.03, 0.25, z + d + 0.03], C.iron);
};

/** A gallery's face (east, `s` 1): pilasters every 4 m, a gold cornice and a dark plinth. */
const gallery = (out: number[], s: number) => {
  const x = s * GALLERY.x;
  const [a, b] = [Math.min(x, x - s * PROUD), Math.max(x, x - s * PROUD)];
  for (let z = GALLERY.north + 2; z <= GALLERY.south - 1; z += 4) {
    box(out, [a, 0, z - 0.25], [b, GALLERY.top - 0.15, z + 0.25], C.iron);
  }
  box(
    out,
    [Math.min(x, x - s * 0.1), GALLERY.top - 0.15, GALLERY.north],
    [Math.max(x, x - s * 0.1), GALLERY.top - 0.02, GALLERY.south],
    C.gold,
  );
  box(
    out,
    [Math.min(x, x - s * 0.08), 0, GALLERY.north],
    [Math.max(x, x - s * 0.08), 0.25, GALLERY.south],
    C.iron,
  );
};

/**
 * A low block of cover, [x0, x1, z0, z1]: a steel coping round its top, a red panel down its long
 * faces, a dark plinth at its foot.
 */
const cover = (out: number[], [x0, x1, z0, z1]: number[], red: number) => {
  const h = COVER.h;
  const e = 0.03;
  box(out, [x0 - e, h - 0.08, z0 - e], [x1 + e, h + 0.02, z1 + e], C.iron);
  box(out, [x0 - e, 0, z0 - e], [x1 + e, 0.16, z1 + e], C.iron);
  const along = x1 - x0 > z1 - z0;
  const faces: [[number, number], [number, number], Vec3][] = along
    ? [
        [
          [x0 + 0.25, z1 + 0.02],
          [x1 - 0.25, z1 + 0.02],
          [0, 0, 1],
        ],
        [
          [x0 + 0.25, z0 - 0.02],
          [x1 - 0.25, z0 - 0.02],
          [0, 0, -1],
        ],
      ]
    : [
        [
          [x1 + 0.02, z0 + 0.25],
          [x1 + 0.02, z1 - 0.25],
          [1, 0, 0],
        ],
        [
          [x0 - 0.02, z0 + 0.25],
          [x0 - 0.02, z1 - 0.25],
          [-1, 0, 0],
        ],
      ];
  for (const [a, b, n] of faces) {
    texWall(out, a, b, 0.3, h - 0.2, n, TEX.PAINT, red);
  }
};

/** Every block's dressing, `red` the light of the red paint (shape/textured.ts lightOf()). */
export const dress = (out: number[], red: number) => {
  bunker(out);
  for (const c of COVER.middle) {
    cover(out, c, red);
  }
  for (const [x0, x1, z0, z1] of COVER.east) {
    cover(out, [x0, x1, z0, z1], red);
    cover(out, [-x1, -x0, z0, z1], red);
  }
  for (const s of [1, -1]) {
    rostrum(out, s, red);
    gallery(out, s);
  }
};
