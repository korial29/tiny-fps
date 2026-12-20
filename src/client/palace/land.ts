// Round the palace: the volcano it stands on (its plateau, its flank falling away, the caldera's
// lava lake north of the throne) and the fortress's four corner towers under gold spires with red
// beacons, and the gatehouse over red's door (demo/conquest/map/north.ts paints them so). Out of
// reach: drawn only. The ground is a polar grid of flat colours shaded by a noise, so no texture
// repeats over hundreds of metres.
import { fbm } from '../../shared/maths/noise';
import { HALL } from '../../shared/palace/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { GILT, basis, place, solid } from '../mesh';
import { quad, vertex } from '../shape/emit';
import { lathe } from '../shape/lathe';
import { box } from '../shape/solid';
import { C, GLOW, RANGES, TOWERS, VOLCANO } from './data';
import { texLevel, texPrism, texWall } from '../shape/textured';

const UP = basis(0, Math.PI / 2);

/** The hall's middle on z, which the volcano's rings are round. */
const MID = (HALL.north + HALL.south) / 2;

/** The ground's height at (x, z): the plateau, its flank, and the caldera's bowl, the lowest of them. */
export const height = (x: number, z: number) => {
  const { rim, drop, far, foot, lake } = VOLCANO;
  const r = Math.hypot(x, z - MID);
  const cone = r < rim ? -drop : -drop - ((r - rim) / (far - rim)) * foot;
  const d = Math.hypot(x - lake.x, z - lake.z);
  const bowl = -lake.down - 2 + Math.max(0, d - lake.r) * 1.4;
  return Math.min(cone, bowl) + (r > rim ? 3 * (fbm(x / 40, z / 40, 71, 3) - 0.5) : 0);
};

/** The rock's colour at (x, z): dark basalt, mottled, redder down toward the lava. */
const rock = (x: number, z: number, y: number): number[] => {
  const n = fbm(x / 23, z / 23, 73, 4);
  const k = 0.07 + 0.09 * n;
  const heat = Math.max(0, Math.min(1, (-y - VOLCANO.lake.down + 14) / 14));
  return [k * 1.15 + heat * 0.25, k * 0.95 + heat * 0.05, k * 0.9];
};

/** The radii of the ground's rings and its sectors round. */
const RINGS = [0, 30, 50, 70, 82, 96, 112, 130, 150, 175, 205, 240, 290, 350, 420];
const SECTORS = 96;

/** The volcano's ground: a polar grid round the hall, its normals from the slopes. */
const ground = (out: number[]) => {
  const at = (i: number, j: number): Vec3 => {
    const a = (j * 2 * Math.PI) / SECTORS;
    const [x, z] = [RINGS[i] * Math.cos(a), MID + RINGS[i] * Math.sin(a)];
    return [x, height(x, z), z];
  };
  const normal = ([x, , z]: Vec3): Vec3 => {
    const e = 2;
    const [dx, dz] = [height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)];
    const l = Math.hypot(dx, 2 * e, dz);
    return [-dx / l, (2 * e) / l, -dz / l];
  };
  for (let i = 0; i + 1 < RINGS.length; i++) {
    for (let j = 0; j < SECTORS; j++) {
      const p = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      const n = p.map(normal);
      quad(
        p,
        () => [0, 1, 0],
        k => vertex(out, p[k], n[k], rock(p[k][0], p[k][2], p[k][1]), -1),
      );
    }
  }
};

/** The caldera's lava lake: a glowing disc, its crust darker where a noise says. */
const lake = (out: number[]) => {
  const { x, z, r, down } = VOLCANO.lake;
  const y = -down;
  const n = 96;
  const rings = [0, 0.08, 0.18, 0.3, 0.42, 0.55, 0.68, 0.8, 0.92, 1.05];
  const at = (i: number, j: number): Vec3 => {
    const a = (j * 2 * Math.PI) / n;
    return [x + rings[i] * r * Math.cos(a), y, z + rings[i] * r * Math.sin(a)];
  };
  const tone = ([px, , pz]: Vec3) => {
    const k = fbm(px / 11, pz / 11, 79, 3);
    return GLOW.crust.map(
      (c, i) => c + (GLOW.lava[i] - c) * Math.min(1, Math.max(0, (k - 0.35) * 3)),
    );
  };
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let j = 0; j < n; j++) {
      const p = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      quad(
        p,
        () => [0, 1, 0],
        k => vertex(out, p[k], [0, 1, 0], tone(p[k]), -2),
      );
    }
  }
};

const BEACON = solid(1, 0, [1, 1]);

/** The four corner towers: octagonal steel shafts, a gold spire and a red beacon on each. */
const towers = (out: number[], light: number) => {
  const { r, h, spire, x, z } = TOWERS;
  for (const tz of z) {
    for (const tx of [x, -x]) {
      texPrism(out, tx, tz, r, -1, h, 8, TEX.METAL, light);
      box(out, [tx - r - 0.2, h - 1.6, tz - r - 0.2], [tx + r + 0.2, h - 1, tz + r + 0.2], C.red);
      lathe(
        out,
        [
          [0, 0],
          [r * 0.85, 0],
          [r * 0.5, spire * 0.25],
          [0.25, spire * 0.92],
          [0, spire],
        ],
        2,
        [tx, h, tz],
        C.gold,
        GILT,
        UP,
        1,
        4,
      );
      const top: Vec3 = [tx, h + spire + 0.5, tz];
      place(out, BEACON, top, basis(0, 0), [0, 0, 0], 0.5, GLOW.beacon);
      for (let i = out.length - BEACON.length + 8; i < out.length; i += 10) {
        out[i] = -2;
      }
    }
  }
};

/** The gatehouse over red's door, past the south wall: a steel block, gold-crowned, lit gate in it. */
const gatehouse = (out: number[], light: number) => {
  const [z0, z1] = [HALL.south + 1, HALL.south + 6];
  const [x0, x1, top] = [-7, 7, 14];
  texWall(out, [x0, z0], [x1, z0], -1, top, [0, 0, -1], TEX.METAL, light);
  texWall(out, [x0, z0], [x0, z1], -1, top, [-1, 0, 0], TEX.METAL, light);
  texWall(out, [x1, z0], [x1, z1], -1, top, [1, 0, 0], TEX.METAL, light);
  texWall(out, [x0, z1], [x1, z1], -1, top, [0, 0, 1], TEX.METAL, light);
  box(out, [x0 - 0.3, top - 0.1, z0 - 0.3], [x1 + 0.3, top + 0.5, z1 + 0.3], C.gold);
  texLevel(out, x0, z0, x1, z1, top + 0.5, TEX.METAL, light);
};

/**
 * The far ranges: a ring of crests round the volcano, their faces toward it dark basalt lit a little
 * at the top, lava glowing down a few gullies. Far in the haze: they read as layered silhouettes.
 */
const ranges = (out: number[]) => {
  const { r0, r1, low, high, n, veins } = RANGES;
  const m = n * 6;
  const foot = -VOLCANO.foot;
  const crest = (j: number) => {
    const a = (j * 2 * Math.PI) / m;
    const k = fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 83, 4);
    const r = r0 + (r1 - r0) * (0.4 + 0.4 * fbm(Math.cos(a) * 5, Math.sin(a) * 5, 89, 2));
    const y = low + (high - low) * Math.max(0, Math.min(1, (k - 0.3) * 2.2));
    return { a, r, y };
  };
  const at = (a: number, r: number, y: number): Vec3 => [r * Math.cos(a), y, MID + r * Math.sin(a)];
  for (let j = 0; j < m; j++) {
    const [c, d] = [crest(j), crest(j + 1)];
    const p = [at(c.a, r0, foot), at(d.a, r0, foot), at(d.a, d.r, d.y), at(c.a, c.r, c.y)];
    const inward: Vec3 = [-Math.cos(c.a) * 0.8, 0.6, -Math.sin(c.a) * 0.8];
    const tone = (q: Vec3) => {
      const t = Math.max(0, (q[1] - foot) / (high - foot));
      return [0.07 + 0.1 * t, 0.05 + 0.06 * t, 0.06 + 0.05 * t];
    };
    quad(
      p,
      () => inward,
      k => vertex(out, p[k], inward, tone(p[k]), -1),
    );
    if (j % Math.round(m / veins) === 3) {
      // A lava vein down the gully, from under the crest to the foot.
      const top = at(c.a, c.r - 4, c.y * 0.7);
      const w = 0.006;
      const v = [at(c.a - w, r0 - 2, foot), at(c.a + w, r0 - 2, foot), top];
      quad(
        [v[0], v[1], v[2], v[2]],
        () => inward,
        k => vertex(out, [v[0], v[1], v[2], v[2]][k], inward, k < 2 ? GLOW.lava : GLOW.crust, -2),
      );
    }
  }
};

/** Everything round the palace, `light` the steel's (shape/textured.ts lightOf()). */
export const land = (out: number[], light: number) => {
  ground(out);
  lake(out);
  ranges(out);
  towers(out, light);
  gatehouse(out, light);
};
