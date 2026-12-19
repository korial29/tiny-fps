// What is drawn in the throne hall over its brushes (shared/palace/): the round columns and their
// braziers, the throne and its emblem on the tower, the banners and the red band down the tower's
// face, the bunker's frames and emblem, the gates, the carpet and the duel's gold ring. Drawn only:
// each stands within or flush on a brush, or out of reach.
import {
  BUNKER,
  COLUMNS,
  GALLERY,
  HALL,
  PARAPET,
  SPOTS,
  TERRACE,
  TOWER,
} from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { GILT, basis } from '../mesh';
import { lathe, ring, rod } from '../shape/lathe';
import { quad, vertex } from '../shape/emit';
import { box, disc } from '../shape/solid';
import { BANNERS, BRAZIER, C, GLOW, SHAFT_R } from './data';
import { glowQuad, texLevel, texWall } from '../shape/textured';

const UP = basis(0, Math.PI / 2);

/** The columns: a fluted-looking shaft of 20 sides, gold rings at its foot and head, a brazier on top. */
const columns = (out: number[]) => {
  for (const [ex, z] of COLUMNS.at) {
    for (const x of [ex, -ex]) {
      const [y0, y1] = [COLUMNS.base, COLUMNS.top];
      const h = y1 - y0;
      lathe(
        out,
        [
          [0, 0],
          [SHAFT_R + 0.12, 0],
          [SHAFT_R + 0.12, 0.18],
          [SHAFT_R, 0.34],
          [SHAFT_R, h - 0.5],
          [SHAFT_R + 0.08, h - 0.36],
          [SHAFT_R + 0.3, h - 0.1],
          [SHAFT_R + 0.3, h],
          [0, h],
        ],
        2,
        [x, y0, z],
        C.steel,
        -1,
        UP,
        1,
        10,
      );
      ring(out, SHAFT_R + 0.06, 0.07, 2, [x, y0 + 0.3, z], UP, C.gold, GILT);
      ring(out, SHAFT_R + 0.1, 0.08, 2, [x, y1 - 0.45, z], UP, C.gold, GILT);
      // The brazier: a gold bowl on the head, its fire glowing in it.
      lathe(
        out,
        [
          [0, 0],
          [0.3, 0],
          [0.45, 0.25],
          [BRAZIER.r, 0.55],
          [BRAZIER.r + 0.06, 0.62],
          [BRAZIER.r - 0.1, 0.62],
          [0, 0.45],
        ],
        2,
        [x, y1, z],
        C.gold,
        GILT,
        UP,
        1,
        6,
      );
      lathe(
        out,
        [
          [0, 0],
          [BRAZIER.r - 0.12, 0],
          [0.55, BRAZIER.flame * 0.4],
          [0.2, BRAZIER.flame * 0.8],
          [0, BRAZIER.flame],
        ],
        1,
        [x, y1 + 0.5, z],
        GLOW.fire,
        -2,
        UP,
        1,
        2,
      );
    }
  }
};

/** The tower's red band under its top on its three faces seen from the hall, and gold trims over it. */
const tower = (out: number[], red: number) => {
  const [t, h, back] = [TOWER.top, TOWER.half, BUNKER.back];
  const [y0, y1] = [t - 1.7, t - 0.9];
  const e = 0.02;
  texWall(out, [-h, back + e], [h, back + e], y0, y1, [0, 0, 1], TEX.PAINT, red);
  for (const s of [1, -1]) {
    texWall(out, [s * (h + e), back], [s * (h + e), HALL.north], y0, y1, [s, 0, 0], TEX.PAINT, red);
  }
  // A gold lip round the top's edge, the throne's balcony.
  box(out, [-h - 0.08, t - 0.12, back - 0.08], [h + 0.08, t + 0.12, back + 0.08], C.gold);
  box(out, [-h - 0.04, y1, back], [h + 0.04, y1 + 0.08, back + 0.06], C.gold);
  box(out, [-h - 0.04, y0 - 0.08, back], [h + 0.04, y0, back + 0.06], C.gold);
  for (const s of [1, -1]) {
    box(out, [s * h - 0.08, t - 0.12, HALL.north], [s * h + 0.08, t + 0.12, back], C.gold);
  }
};

/** The banners down the tower's face over the bunker: red cloth with gold edges, a rod at the top. */
const banners = (out: number[], red: number) => {
  const { n, w, top, foot } = BANNERS;
  const z = BUNKER.back + 0.06;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 3.8;
    const [a, b] = [x - w / 2, x + w / 2];
    texWall(out, [a, z], [b, z], foot + 0.6, top, [0, 0, 1], TEX.FABRIC, red, 0.5);
    // The pointed foot.
    const tip: Vec3 = [x, foot, z];
    const corners: Vec3[] = [[a, foot + 0.6, z], tip, [b, foot + 0.6, z]];
    for (const p of [...corners, ...corners.reverse()]) {
      vertex(out, p, [0, 0, 1], C.red, -1);
    }
    for (const e of [a, b - 0.12]) {
      box(out, [e, foot + 0.6, z], [e + 0.12, top, z + 0.03], C.gold);
    }
    box(out, [a + 0.5, foot + 2.6, z], [b - 0.5, foot + 3.2, z + 0.03], C.gold);
    rod(
      out,
      1,
      [a - 0.2, top + 0.05, z + 0.05],
      [b + 0.2, top + 0.05, z + 0.05],
      [0, 1, 0],
      0.05,
      C.gold,
      GILT,
    );
  }
};

/**
 * The throne on the tower, behind the Dictator's place: a gold seat on a red-carpeted dais, a tall
 * back under a crown of points, and his sun emblem rising over it, seen from the whole floor.
 */
const throne = (out: number[], red: number) => {
  const [x, y, z] = SPOTS.throne;
  // The carpet from the throne to the balcony, and the dais's step behind his place.
  texLevel(
    out,
    x - 1.2,
    z - 1.6,
    x + 1.2,
    BUNKER.back - 0.1,
    y + 0.02,
    TEX.FABRIC,
    red,
    false,
    0.5,
  );
  const back = z - 0.75;
  box(out, [x - 1.6, y, back - 1.4], [x + 1.6, y + 0.3, back], C.gold);
  // The seat, its arms and its back.
  box(out, [x - 0.75, y + 0.3, back - 0.9], [x + 0.75, y + 0.8, back - 0.1], C.gold);
  box(out, [x - 0.62, y + 0.8, back - 0.85], [x + 0.62, y + 0.92, back - 0.2], C.red);
  for (const s of [1, -1]) {
    box(
      out,
      [x + s * 0.75 - 0.12, y + 0.3, back - 0.9],
      [x + s * 0.75 + 0.12, y + 1.15, back],
      C.gold,
    );
  }
  box(out, [x - 0.8, y + 0.3, back - 1.2], [x + 0.8, y + 3, back - 0.9], C.gold);
  box(out, [x - 0.55, y + 0.95, back - 0.92], [x + 0.55, y + 2.6, back - 0.88], C.red);
  for (let i = -2; i <= 2; i++) {
    const tip: Vec3 = [
      x + i * 0.36,
      y + 3 + (i % 2 ? 0.35 : 0.7) - Math.abs(i) * 0.08,
      back - 1.05,
    ];
    rod(out, 1, [x + i * 0.36, y + 2.9, back - 1.05], tip, [1, 0, 0], 0.07, C.gold, GILT, [1, 0.2]);
  }
  // The emblem: a gold ring with its rays, high behind the throne, his sun.
  const sun: Vec3 = [x, y + 5.2, back - 2.4];
  const face = basis(0, 0);
  ring(out, 1.9, 0.14, 2, sun, face, C.gold, GILT);
  disc(out, sun, [0, 0, 1], [1, 0, 0], 1.2, 20, C.red);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = i % 2 ? 2.5 : 3.1;
    rod(
      out,
      0,
      [sun[0] + c * 2, sun[1] + s * 2, sun[2]],
      [sun[0] + c * r, sun[1] + s * r, sun[2]],
      [0, 0, 1],
      0.08,
      C.gold,
      GILT,
      [1, 0.25],
    );
  }
  rod(out, 1, [x, y, sun[2] - 0.1], [x, sun[1] - 1.9, sun[2] - 0.1], [1, 0, 0], 0.12, C.iron);
  // Two standards either side, a red flag on each.
  for (const s of [1, -1]) {
    const px = x + s * 3.2;
    rod(out, 1, [px, y, z], [px, y + 5, z], [1, 0, 0], 0.06, C.gold, GILT);
    texWall(out, [px, z], [px - s * 1.3, z], y + 3.2, y + 4.8, [0, 0, 1], TEX.FABRIC, red, 0.5);
    texWall(
      out,
      [px - s * 1.3, z - 0.01],
      [px, z - 0.01],
      y + 3.2,
      y + 4.8,
      [0, 0, -1],
      TEX.FABRIC,
      red,
      0.5,
    );
  }
};

/** The bunker's steel frame round the slit and the doors, its hatch's rim and the gold emblem over the slit. */
const bunker = (out: number[]) => {
  const { half, front, thick, slit, pier, door, doorH, roof, hatch } = BUNKER;
  const f = front + 0.02;
  box(out, [-pier - 0.1, slit[0] - 0.12, front - 0.1], [pier + 0.1, slit[0], f], C.iron);
  box(out, [-pier - 0.1, slit[1], front - 0.1], [pier + 0.1, slit[1] + 0.12, f], C.iron);
  for (const s of [1, -1]) {
    box(out, [s * pier - 0.1, slit[0], front - 0.1], [s * pier + 0.1, slit[1], f], C.iron);
    // The door's frame on the side wall's face.
    const x = s * (half + 0.02);
    box(
      out,
      [Math.min(x, s * half), 0, door[0] - 0.12],
      [Math.max(x, s * half), doorH + 0.12, door[0]],
      C.iron,
    );
    box(
      out,
      [Math.min(x, s * half), 0, door[1]],
      [Math.max(x, s * half), doorH + 0.12, door[1] + 0.12],
      C.iron,
    );
    box(
      out,
      [Math.min(x, s * half), doorH, door[0]],
      [Math.max(x, s * half), doorH + 0.12, door[1]],
      C.iron,
    );
  }
  const [hx, hz] = [hatch[0], SPOTS.bunker[2]];
  box(out, [-hx - 0.1, roof, hz - hatch[1] - 0.1], [hx + 0.1, roof + 0.1, hz - hatch[1]], C.iron);
  box(out, [-hx - 0.1, roof, hz + hatch[1]], [hx + 0.1, roof + 0.1, hz + hatch[1] + 0.1], C.iron);
  for (const s of [1, -1]) {
    box(
      out,
      [s > 0 ? hx : -hx - 0.1, roof, hz - hatch[1]],
      [s > 0 ? hx + 0.1 : -hx, roof + 0.1, hz + hatch[1]],
      C.iron,
    );
  }
  // His emblem over the slit, and a red band along the bunker's brow.
  const sun: Vec3 = [0, (slit[1] + BUNKER.wall) / 2, front + 0.04];
  disc(out, sun, [0, 0, 1], [1, 0, 0], 0.34, 16, C.red);
  ring(out, 0.36, 0.05, 1, sun, basis(0, 0), C.gold, GILT);
  box(out, [-half, roof - 0.18, front], [half, roof - 0.06, front + 0.03], C.red);
  // The bunker's dark inside, seen through the slit and the doors: its back is the tower's face.
  box(out, [-half + thick, 0.01, BUNKER.back], [half - thick, 0.02, front - thick], C.iron);
};

/**
 * The gates: red's at the south wall behind the terrace, lit from within under a gold lintel; the
 * guards' two doors in the north wall, dark, a red lamp over each.
 */
const gates = (out: number[]) => {
  const z = HALL.south - 0.02;
  const [y0, y1] = [TERRACE.top, TERRACE.top + 4.4];
  glowQuad(
    out,
    [
      [-3.2, y0, z],
      [3.2, y0, z],
      [3.2, y1, z],
      [-3.2, y1, z],
    ],
    [0, 0, -1],
    [GLOW.gate, GLOW.gate, [0.5, 0.3, 0.15], [0.5, 0.3, 0.15]],
  );
  box(out, [-3.6, y1, z - 0.15], [3.6, y1 + 0.4, z], C.gold);
  for (const s of [1, -1]) {
    box(out, [s * 3.2 - 0.2, y0, z - 0.15], [s * 3.2 + 0.2, y1, z], C.iron);
  }
  const n = HALL.north + 0.02;
  for (const s of [1, -1]) {
    const x = s * 14;
    box(out, [x - 1.7, 0, n], [x + 1.7, 3.7, n + 0.1], C.iron);
    box(out, [x - 1.4, 0, n + 0.1], [x + 1.4, 3.4, n + 0.12], C.void);
    box(out, [x - 0.04, 0, n + 0.12], [x + 0.04, 3.4, n + 0.14], C.iron);
    glowQuad(
      out,
      [
        [x - 0.3, 4.0, n + 0.12],
        [x + 0.3, 4.0, n + 0.12],
        [x + 0.3, 4.3, n + 0.12],
        [x - 0.3, 4.3, n + 0.12],
      ],
      [0, 0, 1],
      GLOW.beacon,
    );
  }
};

/** The carpet from red's steps to the barricade before the bunker, and the duel's gold ring. */
const floor = (out: number[], red: number) => {
  const y = 0.02;
  texLevel(out, -1.5, -15.4, 1.5, TERRACE.z - 2, y, TEX.FABRIC, red, false, 0.5);
  for (const s of [1, -1]) {
    box(out, [s * 1.5 - 0.08, 0, -15.4], [s * 1.5 + 0.08, y + 0.005, TERRACE.z - 2], C.gold);
  }
  const [cx, , cz] = SPOTS.arena;
  // The duel's ring, a gold inlay flush in the floor round the middle.
  const n = 64;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n];
    const at = (r: number, t: number): Vec3 => [
      cx + r * Math.cos(t),
      0.015,
      cz + 3 + r * Math.sin(t),
    ];
    const p = [at(5.85, a), at(5.85, b), at(6.15, b), at(6.15, a)];
    quad(
      p,
      () => [0, 1, 0],
      k => vertex(out, p[k], [0, 1, 0], C.gold, GILT),
    );
  }
  // A gold cap along each of the galleries' parapet blocks.
  for (const s of [1, -1]) {
    const [a, b] = [s * GALLERY.x, s * (GALLERY.x + PARAPET.depth)];
    for (const [z0, z1] of PARAPET.runs) {
      const top = GALLERY.top + PARAPET.h;
      box(
        out,
        [Math.min(a, b) - 0.03, top, z0 - 0.03],
        [Math.max(a, b) + 0.03, top + 0.06, z1 + 0.03],
        C.gold,
      );
    }
  }
};

/** Everything drawn in the hall, `red` the light of the red cloth (shape/textured.ts lightOf()). */
export const hall = (out: number[], red: number) => {
  columns(out);
  tower(out, red);
  banners(out, red);
  throne(out, red);
  bunker(out);
  gates(out);
  floor(out, red);
};
