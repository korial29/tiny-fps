// The two bases of the insurgent city in capture the flag (the user, 2027-01-01), known at first sight in the city's
// own look: the flag's dish, lit in its side's colour; its faction's emblem on a plinth by the way in and on banners;
// sandbags; and the crates up to the shed's roof. Solid: shared/revolt/bases.ts.
import { FLAGS, PLINTHS, STACK, WALLS } from '../../../shared/revolt/bases';
import type { Crests } from '../../emblem/crests';
import { banner } from '../../emblem/banner';
import { statue } from '../../emblem/statue';
import type { LampAt } from '../../fort/data';
import { CREST_CLOTHS } from '../../highline/data';
import type { Vec3 } from '../../mesh';
import { block, lid, ring, swept } from '../../shape/rounded';
import { rod } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint, pose, scale } from '../kit';
import type { Site } from '../kit';
import { crate } from '../props';
import { worn } from '../shops/front';
import { bags } from '../street/riot';
import type { Places } from '../street/west';
import { CONCRETE, DISH, EMBLEM, FACING, GLOWS, HUNG, SACKING, SIDES } from './data';
import type { Hung } from './data';
import { sheets } from './sheets';

/** The flag's dish at `k`'s base: steel, its enamel band, the light sunk in its rim. */
const dish = (s: Site, k: number) => {
  const [x, , z] = FLAGS[k];
  const { r, h, band, ring: lit, sides } = DISH;
  const { enamel, light } = SIDES[k];
  const at = (q: number) => ring(x, z, q, sides);
  const steel = paint(s.out, worn([0.2, 0.205, 0.21], 40 + k), CHROME);
  swept(steel, at(r), [
    [0, 0],
    [0, h * 0.55],
    [-0.03, h],
    [lit - r + 0.03, h],
  ]);
  swept(paint(s.out, light, LIGHT), at(lit + 0.03), [
    [0, h],
    [-0.01, h + 0.006],
    [-0.05, h + 0.006],
    [-0.06, h],
  ]);
  swept(steel, at(lit - 0.03), [
    [0, h],
    [band - lit + 0.03, h],
  ]);
  swept(paint(s.out, worn(enamel, 50 + k), LACQUER), at(band), [
    [0, h],
    [-0.012, h + 0.008],
    [-0.4, h + 0.008],
    [-0.412, h],
  ]);
  lid(steel, at(band - 0.41), h);
  // Its bolts.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * Math.PI) / 6;
    const [bx, bz] = [x + (r - 0.09) * Math.cos(a), z + (r - 0.09) * Math.sin(a)];
    swept(steel, ring(bx, bz, 0.026, 6), [
      [0, h - 0.01],
      [0, h + 0.012],
      [-0.026, h + 0.014],
    ]);
  }
};

/** A lamp's arm and its shade over a great banner. */
const spot = (s: Site, { top: [x, y, z], yaw, reach }: Hung) => {
  const at = pose([x, y + GLOWS.lamp.up, z], yaw);
  const iron = paint(s.out, [0.06, 0.06, 0.065], CHROME, at);
  const { out } = GLOWS.lamp;
  rod(iron, [0, 0, reach], [0, 0.16, -out * 0.6], 0.02, 8);
  rod(iron, [0, 0.16, -out * 0.6], [0, 0, -out], 0.02, 8);
  block(iron, [-0.34, -0.06, -out - 0.08], [0.34, 0.03, -out + 0.08], 0.05);
  block(
    paint(s.out, [2.4, 2.1, 1.6], LIGHT, at),
    [-0.3, -0.09, -out - 0.05],
    [0.3, -0.05, -out + 0.05],
    0.03,
  );
};

const MID = (b: readonly number[]): Vec3 => [(b[0] + b[1]) / 2, b[2], (b[4] + b[5]) / 2];

/** The crates against the shed: four, each its own, no two quite square to each other. */
const stack = (s: Site) => {
  const [x, , z] = MID(STACK);
  const w = (STACK[1] - STACK[0]) / 4;
  [-1, 1].forEach((e, i) => {
    [-1, 1].forEach((g, j) => {
      const seed = 80 + 2 * i + j;
      const at = pose([x + e * w, 0, z + g * w], 0.03 * (seed - 81.5));
      crate(s, at, w - 0.02, STACK[3], w - 0.02, seed, [0.44 - 0.05 * j, 0.33 - 0.03 * i, 0.18]);
    });
  });
};

/** A wall of bags from afar: a rounded course on another, no two in line. */
const courses = (s: Site, k: number) => {
  const [x0, x1, , h, z0, z1] = WALLS[k];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const [o, e] = [(i / n) * 0.06 + (i % 2) * 0.03, (i % 2) * 0.07];
    block(
      paint(s.out, worn(scale(SACKING, 0.9 + 0.1 * (i % 2)), 70 + i)),
      [x0 + o, (i * h) / n, z0 + e],
      [x1 - o, ((i + 1) * h) / n, z1 - e],
      0.14,
      0.07,
    );
  }
};

/** Draws both; what they throw on the ground round them. */
export const bases = ({ land, near, far }: Places, crests: Crests): LampAt[] =>
  FLAGS.flatMap((flag, k) => {
    const [role] = crests[k];
    const { enamel, color } = SIDES[k];
    dish(land, k);
    bags(near(flag[0], flag[2]), WALLS[k], dice(300 + k));
    courses(far(flag[0], flag[2]), k);
    if (k) {
      stack(near(flag[0], flag[2]));
      stack(far(flag[0], flag[2]));
    } else {
      sheets(near(flag[0], flag[2]));
      sheets(far(flag[0], flag[2]));
    }
    const [x0, x1, , top, z0, z1] = PLINTHS[k];
    block(
      paint(land.out, worn(CONCRETE, 60 + k)),
      [x0 - 0.03, 0, z0 - 0.03],
      [x1 + 0.03, 0.16, z1 + 0.03],
      0.06,
    );
    block(
      paint(land.out, worn(CONCRETE, 62 + k)),
      [x0 + 0.03, 0.14, z0 + 0.03],
      [x1 - 0.03, top, z1 - 0.03],
      0.07,
    );
    block(
      paint(land.out, worn(enamel, 64 + k), LACQUER),
      [x0 + 0.02, top - 0.24, z0 + 0.02],
      [x1 - 0.02, top - 0.14, z1 - 0.02],
      0.075,
      0.01,
    );
    if (role !== undefined) {
      const [x, , z] = MID(PLINTHS[k]);
      statue(land.out, { role, foot: [x, top, z], yaw: FACING[k], ...EMBLEM });
      for (const at of HUNG[k]) {
        banner(land.out, { role, cloth: CREST_CLOTHS[k], ...at, lamp: EMBLEM.glow });
      }
    }
    const [great] = HUNG[k];
    spot(land, great);
    const { dish: low, lamp } = GLOWS;
    const side = Math.sign(flag[0]);
    return [
      { at: [flag[0], low.up, flag[2]], low: 0.01, color, range: low.range },
      {
        at: [great.top[0] - side * lamp.out, great.top[1] + lamp.up, great.top[2]],
        low: 0.3,
        color: [1.3, 1.15, 0.9],
        range: lamp.range,
      },
    ] satisfies LampAt[];
  });
