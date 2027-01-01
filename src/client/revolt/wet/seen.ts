// What the puddles mirror, gathered once at load from where the city's own data puts it: its largest boxes and
// its lights, so a wall, a car or a lamp that moves there moves in the water too.
import { CARS, boxesOf } from '../../../shared/revolt/cars';
import { HALL } from '../../../shared/revolt/data';
import type { Box } from '../../../shared/revolt/data';
import type { Brush } from '../../../shared/world';
import { bulbOf } from '../../fort/lamps';
import type { Vec3 } from '../../mesh';
import { PAINTS } from '../cars/data';
import { HELD, LAMPS } from '../data';
import type { Rgb } from '../kit';
import { FIRES, PUDDLES } from '../street/data';
import { FIRE_GLOW, LAMP_GLOW, MIRRORED, STREAK } from './data';
import type { Sign } from './signs';

/** A box in the water: its plan, its top, its colour; over TALL it has lit windows. */
export interface Seen {
  plan: [number, number, number, number];
  top: number;
  rgb: Rgb;
}
/** A light in the water: `kind` under 0 a lamp, 0 a fire, over it the number of its sign. */
export interface Glow {
  at: Vec3;
  rgb: Rgb;
  r: number;
  kind: number;
}

const WALL: Rgb = [0.05, 0.038, 0.034];
const TOWER: Rgb = [0.016, 0.02, 0.032];

const wallsOf = (brushes: readonly Brush[]): Seen[] =>
  brushes
    .filter(
      b =>
        !b.ghost &&
        b.min[1] < 0.2 &&
        b.max[1] >= MIRRORED.high &&
        Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]) >= MIRRORED.wide,
    )
    .map(b => ({
      plan: [b.min[0], b.max[0], b.min[2], b.max[2]],
      top: b.max[1],
      rgb: b.max[1] > 20 ? TOWER : WALL,
    }));

/** The city's largest boxes: the leader's tower, its towers and houses, then its cars. */
export const boxesSeen = (brushes: readonly Brush[]): Seen[] => {
  const cars = CARS.map((c): Seen => {
    const all: Box[] = boxesOf(c);
    const [lo, hi] = [0, 1].map(e =>
      [0, 2, 4].map(a => (e ? Math.max : Math.min)(...all.map(b => b[a + e]))),
    );
    const rgb = c.wear === 'burnt' ? ([0.1, 0.09, 0.08] as const) : PAINTS[c.paint];
    return {
      plan: [lo[0], hi[0], lo[2], hi[2]],
      top: hi[1],
      rgb: [rgb[0] * 0.1, rgb[1] * 0.1, rgb[2] * 0.11],
    };
  });
  const hall: Seen = {
    plan: [-HALL.x, HALL.x, HALL.z0, HALL.z1],
    top: HALL.tower,
    rgb: TOWER,
  };
  const walls = wallsOf(brushes);
  walls.sort((a, b) => b.top - a.top);
  return [hall, ...walls.slice(0, MIRRORED.boxes - 1 - cars.length), ...cars].slice(
    0,
    MIRRORED.boxes,
  );
};

/** The lights a puddle can show, the nearest to one first. */
export const glowsSeen = (signs: readonly Sign[]): Glow[] => {
  const all: Glow[] = [
    ...[...HELD, ...LAMPS].map((l): Glow => ({ at: bulbOf(l), rgb: LAMP_GLOW, r: 0.16, kind: -1 })),
    ...FIRES.map(([x, y, z, , , , k]): Glow => ({
      at: [x, y + 0.9 * k, z],
      rgb: FIRE_GLOW,
      r: 0.9 * k,
      kind: 0,
    })),
    ...signs.map(({ at, rgb, r }, i): Glow => ({ at, rgb, r: r * 0.6, kind: i + 1 })),
  ];
  const far = ({ at }: Glow) =>
    Math.min(...PUDDLES.map(([x, z]) => Math.hypot(at[0] - x, at[2] - z)));
  return all
    .map(g => ({ g, d: far(g) }))
    .filter(({ d }) => d < MIRRORED.reach)
    .sort((a, b) => a.d - b.d)
    .slice(0, MIRRORED.lights)
    .map(({ g }) => g);
};

/** The gain of a light's streak by its kind. */
export const gainOf = ({ kind }: Glow) =>
  kind < 0 ? STREAK.lamp : kind === 0 ? STREAK.fire : STREAK.neon;
