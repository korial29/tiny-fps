// The Dictator's bunker drawn over its brushes (shared/palace/data.ts BUNKER, the user,
// 2026-12-19: a real fortified bunker, massive, read from red's spawn): the concrete glacis leaning
// on its front and sides over the ghost steps under it, a steel embrasure round the firing slit and
// a dark inside behind it, steel frames on the doors, the slab's red brow with his emblem and two
// red lamps, iron ribs up its walls and the hatch's rim. Drawn only, flush on or proud of a brush.
import { BUNKER, SPOTS } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { GILT, basis } from '../mesh';
import { ring } from '../shape/lathe';
import { box, disc } from '../shape/solid';
import { glowQuad, normalOf, texQuad, texWall } from '../shape/textured';
import { C, GLOW } from './data';

const {
  half,
  front,
  back,
  wall,
  roof,
  brim,
  lip,
  setback,
  thick,
  slit,
  pier,
  door,
  doorH,
  hatch,
  glacis,
} = BUNKER;

/** A concrete face of corners `p`, facing `toward`, the texture laid along `du` and `dv`. */
const face = (out: number[], p: Vec3[], toward: Vec3, light: number, du: Vec3, dv: Vec3) =>
  texQuad(out, p, normalOf(p, toward), TEX.CONCRETE, light, du, dv);

/**
 * The glacis: a slope from the slit's sill down to `foot` out on the floor, across the front, down
 * each side from glacis.from, a hip at each front corner, a closing end at its back on each side.
 */
const slopes = (out: number[], light: number) => {
  const [g, y] = [glacis.foot, slit[0]];
  const up: Vec3 = [0, 1, 0];
  const fz = front;
  face(
    out,
    [
      [-half, y, fz],
      [half, y, fz],
      [half, 0, fz + g],
      [-half, 0, fz + g],
    ],
    [0, g, y],
    light,
    [1, 0, 0],
    [0, y / Math.hypot(g, y), -g / Math.hypot(g, y)],
  );
  for (const s of [1, -1]) {
    const x = s * half;
    const toe = x + s * g;
    face(
      out,
      [
        [x, y, glacis.from],
        [x, y, fz],
        [toe, 0, fz],
        [toe, 0, glacis.from],
      ],
      [s * g, y, 0],
      light,
      [0, 0, 1],
      up,
    );
    // The hip at the front corner: a triangle, drawn as a quad with two corners on one point.
    const tip: Vec3 = [x, y, fz];
    face(out, [tip, tip, [x, 0, fz + g], [toe, 0, fz]], [s, 1, 1], light, [1, 0, 0], [0, 0, 1]);
    // The side's back end, a vertical triangle against the wall by the door.
    const z = glacis.from;
    face(
      out,
      [
        [x, y, z],
        [x, y, z],
        [toe, 0, z],
        [x, 0, z],
      ],
      [0, 0, -1],
      light,
      [1, 0, 0],
      up,
    );
    // A steel shoe along each toe, the slope's foot.
    box(
      out,
      [Math.min(x, toe) - 0.04, 0, glacis.from],
      [Math.max(x, toe) + 0.04, 0.08, fz],
      C.iron,
    );
  }
  box(out, [-half - g, 0, fz + g - 0.06], [half + g, 0.08, fz + g + 0.04], C.iron);
};

/**
 * The firing slit: a steel embrasure round its opening (its sill, its hood and the piers' cheeks
 * proud of the face), a dark lining through the wall, and the inside's back wall, ceiling and floor
 * dark so the slit reads black from the floor.
 */
const slitFrame = (out: number[]) => {
  const f = front;
  const lip = 0.18;
  box(out, [-pier - 0.25, slit[0] - 0.2, f - 0.04], [pier + 0.25, slit[0], f + lip], C.iron);
  box(
    out,
    [-pier - 0.25, slit[1], f - 0.04],
    [pier + 0.25, slit[1] + 0.26, f + lip + 0.12],
    C.iron,
  );
  for (const s of [1, -1]) {
    const x = s * pier;
    box(
      out,
      [Math.min(x, x + s * 0.25), slit[0], f - 0.04],
      [Math.max(x, x + s * 0.25), slit[1], f + lip],
      C.iron,
    );
  }
  // Vertical bars in the slit's mouth, every 1.4 m, thin enough to shoot past.
  for (let x = -pier + 1.4; x < pier - 0.5; x += 1.4) {
    box(out, [x - 0.05, slit[0], f - 0.12], [x + 0.05, slit[1], f - 0.02], C.iron);
  }
  // The dark inside: the tower's face behind, the slab's underside, the walls' inner faces.
  const [x0, x1, z0, z1] = [-half + thick, half - thick, back, front - thick];
  box(out, [x0, 0, z0], [x1, wall, z0 + 0.02], C.void);
  const [hx, hz, hh] = [hatch[0], SPOTS.bunker[2], hatch[1]];
  for (const [a, b] of [
    [z0, hz - hh],
    [hz + hh, z1],
  ]) {
    box(out, [x0, wall - 0.02, a], [x1, wall, b], C.void);
  }
  for (const s of [1, -1]) {
    box(out, [s > 0 ? hx : x0, wall - 0.02, hz - hh], [s > 0 ? x1 : -hx, wall, hz + hh], C.void);
  }
  box(out, [x0, 0.01, z0], [x1, 0.02, z1], C.iron);
  box(out, [x0, 0, z1 - 0.02], [x1, wall, z1], C.void);
  for (const s of [1, -1]) {
    const x = s * (half - thick);
    for (const [a, b] of [
      [z0, door[0]],
      [door[1], z1],
    ]) {
      box(out, [Math.min(x, x - s * 0.02), 0, a], [Math.max(x, x - s * 0.02), wall, b], C.void);
    }
  }
};

/** The doors' heavy steel frames, a step plate before each. */
const doors = (out: number[]) => {
  for (const s of [1, -1]) {
    const x = s * half;
    const [a, b] = [Math.min(x, x + s * 0.16), Math.max(x, x + s * 0.16)];
    box(out, [a, 0, door[0] - 0.3], [b, doorH + 0.3, door[0]], C.iron);
    box(out, [a, 0, door[1]], [b, doorH + 0.3, door[1] + 0.3], C.iron);
    box(out, [a, doorH, door[0] - 0.3], [b, doorH + 0.3, door[1] + 0.3], C.iron);
    // A red lamp over the door.
    const lx = x + s * 0.17;
    glowQuad(
      out,
      [
        [lx, doorH + 0.08, door[0] + 0.7],
        [lx, doorH + 0.08, door[1] - 0.7],
        [lx, doorH + 0.22, door[1] - 0.7],
        [lx, doorH + 0.22, door[0] + 0.7],
      ],
      [s, 0, 0],
      GLOW.beacon,
    );
  }
};

/** The slab's brow: a red band round its three open faces, gold edges, his sun, two red lamps. */
const brow = (out: number[], red: number) => {
  // A thin red band under the slab's top: the slab itself stays dark concrete.
  const [y0, y1] = [roof - 0.6, roof - 0.3];
  const fz = front + lip + 0.02;
  const hx = half + brim + 0.02;
  const bz = back + setback;
  texWall(out, [-hx, fz], [hx, fz], y0, y1, [0, 0, 1], TEX.PAINT, red);
  for (const s of [1, -1]) {
    texWall(out, [s * hx, bz], [s * hx, fz], y0, y1, [s, 0, 0], TEX.PAINT, red);
  }
  for (const y of [y0 - 0.06, y1]) {
    box(out, [-hx - 0.02, y, fz - 0.04], [hx + 0.02, y + 0.06, fz + 0.03], C.gold);
    for (const s of [1, -1]) {
      const x = s * hx;
      box(
        out,
        [Math.min(x, x + s * 0.03) - 0.02, y, bz],
        [Math.max(x, x + s * 0.03) + 0.02, y + 0.06, fz],
        C.gold,
      );
    }
  }
  // His sun on the slab's face, over the slit's middle.
  const sun: Vec3 = [0, (wall + y0) / 2, fz + 0.04];
  disc(out, sun, [0, 0, 1], [1, 0, 0], 0.5, 20, C.void);
  ring(out, 0.62, 0.08, 1, sun, basis(0, 0), C.gold, GILT);
  disc(out, [sun[0], sun[1], sun[2] + 0.02], [0, 0, 1], [1, 0, 0], 0.3, 16, C.gold, GILT);
  for (const s of [1, -1]) {
    const x = s * 4.2;
    const [l0, l1] = [wall + 0.15, y0 - 0.15];
    box(out, [x - 0.3, l0 - 0.1, fz], [x + 0.3, l1 + 0.1, fz + 0.12], C.iron);
    glowQuad(
      out,
      [
        [x - 0.2, l0, fz + 0.13],
        [x + 0.2, l0, fz + 0.13],
        [x + 0.2, l1, fz + 0.13],
        [x - 0.2, l1, fz + 0.13],
      ],
      [0, 0, 1],
      GLOW.beacon,
    );
  }
};

/**
 * The break between the bunker and the tower: a dark joint on the tower's face over the setback's
 * low step, and an iron coping along the step's edge.
 */
const joint = (out: number[]) => {
  const y = wall + 0.4;
  const hx = half + brim;
  box(out, [-hx, y, back], [hx, roof + 0.9, back + 0.03], C.void);
  box(
    out,
    [-hx - 0.04, y - 0.1, back + setback - 0.08],
    [hx + 0.04, y + 0.06, back + setback],
    C.iron,
  );
};

/** Iron ribs up the walls over the slit and along the sides, and the hatch's raised rim. */
const ribs = (out: number[]) => {
  for (let x = -half + 0.6; x <= half - 0.5; x += 1.9) {
    box(out, [x - 0.12, slit[1] + 0.26, front], [x + 0.12, wall, front + 0.1], C.iron);
  }
  for (const s of [1, -1]) {
    const x = s * half;
    for (const z of [back + 0.5, door[0] - 0.7, glacis.from - 0.4]) {
      box(
        out,
        [Math.min(x, x + s * 0.1), 0, z - 0.15],
        [Math.max(x, x + s * 0.1), wall, z + 0.15],
        C.iron,
      );
    }
  }
  const [hx, hz, hh] = [hatch[0], SPOTS.bunker[2], hatch[1]];
  const t = 0.18;
  box(out, [-hx - t, roof, hz + hh], [hx + t, roof + 0.16, hz + hh + t], C.iron);
  for (const s of [1, -1]) {
    const x = s * hx;
    box(
      out,
      [Math.min(x, x + s * t), roof, hz - hh],
      [Math.max(x, x + s * t), roof + 0.16, hz + hh],
      C.iron,
    );
  }
};

/** The bunker's drawing, `red` the light of its red paint, `armour` the light of its glacis's darker concrete. */
export const bunker = (out: number[], red: number, armour: number) => {
  slopes(out, armour);
  slitFrame(out);
  doors(out);
  brow(out, red);
  ribs(out);
  joint(out);
};
