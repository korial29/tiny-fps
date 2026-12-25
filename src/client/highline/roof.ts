// Rooftop plant, drawn only: the map's steel crates dressed as air-conditioning units (louvres on
// their sides, a fan flush on top), aerials on the two masts, whose tops are no perch, and water
// tanks, plant boxes and aerials on the roofs of the city round the map, where nobody runs.
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { STREET } from '../city/data';
import { area } from '../city/street';
import type { WorldDef } from '../../shared/world';
import type { Tiers } from '../render/detail/tiers';
import { close } from '../render/detail/tiers';
import {
  BRIGHT,
  DARK,
  LEAN,
  PLANT_REACH,
  RAIL_HIGH,
  RAIL_IN,
  RAIL_PITCH,
  SLAT,
  TANK,
  TANK_LEGS,
  TANK_TOP,
} from './data';
import type { Out } from './parts';
import { bar, cube, drum, plate } from './parts';

/** A crate of the map: a steel box 0.8 to 2.2 m high and 2.5 m or more across, standing on a roof. */
export const isCrate = (b: Brush, floor: number) =>
  b.top == TEX.STEEL &&
  b.side == TEX.STEEL &&
  !b.slick &&
  !b.ghost &&
  b.min[1] > floor &&
  b.max[1] - b.min[1] >= 0.8 &&
  b.max[1] - b.min[1] <= 2.2 &&
  Math.min(b.max[0] - b.min[0], b.max[2] - b.min[2]) >= 2.5;

/**
 * A crate as an air-conditioning unit: on each long side a louvre, pale painted slats leaning out over
 * a darker panel; a fan's grille flush on top. The slats are near detail (lod.ts): far off, one
 * panel leaning as they do stands in for them.
 */
const unit = (t: Tiers, { min, max }: Brush) => {
  const along = max[0] - min[0] >= max[2] - min[2] ? 0 : 2;
  const across = along == 0 ? 2 : 0;
  const [a0, a1] = [min[along] + 0.3, max[along] - 0.3];
  const [y0, y1] = [min[1] + 0.2, max[1] - 0.4];
  for (const [face, out] of [
    [min[across], -1],
    [max[across], 1],
  ]) {
    const p = (a: number, y: number, d: number): Vec3 => {
      const v: Vec3 = [0, y, 0];
      v[along] = a;
      v[across] = face + out * d;
      return v;
    };
    plate(t.bare, p(a0, y0, 0.005), p(a1, y0, 0.005), p(a1, y1, 0.005), p(a0, y1, 0.005), 0.35);
    let low = y1;
    for (let y = y1; y - SLAT >= y0 - 1e-6; y -= SLAT) {
      low = y - SLAT * 0.9;
      plate(
        t.near,
        p(a0, y, 0.01),
        p(a1, y, 0.01),
        p(a1, y - SLAT * 0.9, LEAN),
        p(a0, y - SLAT * 0.9, LEAN),
        1,
        TEX.PAINT,
      );
    }
    // A shade darker for the panel seen between the slats.
    plate(
      t.far,
      p(a0, y1, 0.01),
      p(a1, y1, 0.01),
      p(a1, low, LEAN),
      p(a0, low, LEAN),
      0.8,
      TEX.PAINT,
    );
  }
  const r = 0.3 * Math.min(max[0] - min[0], max[2] - min[2]);
  // Flush on top, as the backing on the sides: no shadow (Tiers.bare).
  drum(
    t.bare,
    (min[0] + max[0]) / 2,
    (min[2] + max[2]) / 2,
    r,
    max[1],
    max[1] + 0.03,
    10,
    1,
    TEX.GRATE,
  );
};

/** A mast whose top is no perch (slick), 10 m or taller: two cross-arms with panel aerials, and a whip on top. */
const aerials = (o: Out, { min, max }: Brush) => {
  const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  for (const [y, k] of [
    [max[1] - 1.2, 1.3],
    [max[1] - 3, 1],
  ]) {
    bar(o, [x - k, y, z], [x + k, y, z], 0.1);
    bar(o, [x, y, z - k], [x, y, z + k], 0.1);
  }
  for (const [dx, dz] of [
    [1.25, 0],
    [-1.25, 0],
    [0, 1.25],
    [0, -1.25],
  ]) {
    const y = max[1] - 1.2;
    cube(
      o,
      [x + dx - (dz ? 0.18 : 0.05), y - 0.7, z + dz - (dx ? 0.18 : 0.05)],
      [x + dx + (dz ? 0.18 : 0.05), y + 0.6, z + dz + (dx ? 0.18 : 0.05)],
      BRIGHT,
    );
  }
  bar(o, [x, max[1], z], [x, max[1] + 3, z], 0.06, BRIGHT);
};

/** Whether the box min..max meets a brush of `all` other than `b`. */
const meets = (all: Brush[], b: Brush, min: Vec3, max: Vec3) =>
  all.some(o => o !== b && [0, 1, 2].every(a => o.min[a] < max[a] && o.max[a] > min[a]));

/**
 * A city roof's plant: a water tank on legs at one corner, a plant box with a fan at the other, an
 * aerial on some; its guardrail is near detail (lod.ts), under a pixel thick from further off.
 */
const plant = (t: Tiers, b: Brush, all: Brush[], k: number) => {
  const o = t.base;
  const { min, max } = b;
  const top = max[1];
  const [sx, sz] = [k % 2 ? 1 : -1, k % 3 ? 1 : -1];
  const corner = (dx: number, dz: number, s: number): [number, number] => [
    sx * dx > 0 ? max[0] - s : min[0] + s,
    sz * dz > 0 ? max[2] - s : min[2] + s,
  ];
  const [tx, tz] = corner(1, 1, 2.4);
  if (!meets(all, b, [tx - 1.6, top + 0.01, tz - 1.6], [tx + 1.6, top + 5, tz + 1.6])) {
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      bar(o, [tx + dx, top, tz + dz], [tx + dx, top + TANK_LEGS, tz + dz], 0.15);
    }
    drum(o, tx, tz, TANK, top + TANK_LEGS, top + TANK_TOP, 8, 0.75, TEX.PAINT);
  }
  const [hx, hz] = corner(-1, -1, 2.5);
  if (!meets(all, b, [hx - 1.6, top + 0.01, hz - 1.1], [hx + 1.6, top + 2, hz + 1.1])) {
    cube(o, [hx - 1.5, top, hz - 1], [hx + 1.5, top + 1.4, hz + 1], 0.9);
    drum(t.bare, hx, hz, 0.6, top + 1.4, top + 1.45, 8, 1, TEX.GRATE);
  }
  // A guardrail round the roof, set in from its edge: nobody comes up here.
  const [x0, x1, z0, z1] = [min[0] + RAIL_IN, max[0] - RAIL_IN, min[2] + RAIL_IN, max[2] - RAIL_IN];
  const ring: [number, number][] = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % 4];
    bar(t.near, [ax, top + RAIL_HIGH, az], [bx, top + RAIL_HIGH, bz], 0.06, BRIGHT);
    const m = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / RAIL_PITCH));
    for (let j = 0; j < m; j++) {
      const u = j / m;
      bar(
        t.near,
        [ax + (bx - ax) * u, top, az + (bz - az) * u],
        [ax + (bx - ax) * u, top + RAIL_HIGH, az + (bz - az) * u],
        0.05,
        BRIGHT,
      );
    }
  });
  if (k % 3 == 0) {
    const [ax, az] = corner(1, -1, 1.5);
    bar(o, [ax, top, az], [ax, top + 7, az], 0.12, DARK);
  }
};

/**
 * The rooftop plant of a drawn city: `map` the map's brushes, `city` the skyline's round it (both
 * as drawn, city.ts), `def` the map it is drawn for; into `t` (lod.ts), its base returned.
 */
export const rooftops = (
  map: Brush[],
  city: Brush[],
  def: WorldDef,
  t: Tiers = close(),
): number[] => {
  const o = t.base;
  for (const b of map) {
    if (isCrate(b, def.floor)) {
      unit(t, b);
    } else if (b.slick && b.max[1] - b.min[1] >= 10 && (!def.yard || b.max[0] - b.min[0] < 2)) {
      aerials(o, b);
    }
  }
  const box = area(def);
  const [cx, cz] = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
  city.forEach((b, k) => {
    const near =
      Math.hypot((b.min[0] + b.max[0]) / 2 - cx, (b.min[2] + b.max[2]) / 2 - cz) <= PLANT_REACH;
    if (
      near &&
      b.min[1] <= STREET &&
      b.top == TEX.CONCRETE &&
      b.max[0] - b.min[0] >= 10 &&
      b.max[2] - b.min[2] >= 10
    ) {
      plant(t, b, city, k);
    }
  });
  return o;
};
