// The arena's own craters, modelled: a shallow bowl, a soft lip and its blanket on the level floor.
// What they look like comes from the same shape as the shader's (glsl.ts ct()), worked out here at
// each vertex: the slopes in the normals, the sun's crescent of shadow and the pale rim in the tone.
import { clamp } from '../../shared/maths/clamp';
import { hash } from '../../shared/maths/hash';
import { noise } from '../../shared/maths/noise';
import { craterOf } from '../../shared/moon';
import { TAU } from '../../shared/physics';
import { ground, raise } from '../../shared/relief';
import { TEX } from '../../shared/types';
import type { World, WorldDef } from '../../shared/world';
import { ease, span } from '../shape/ease';
import { C, W, Z } from './constants';
import { ARENA, CRATER_MIN } from './data';
import { rifted } from './rift';

/** Whether the arena's floor at y 0, with nothing standing on it, runs under the whole circle, half a metre in from its edge. */
const bare = ({ brushes }: WorldDef, x: number, z: number, r: number) =>
  // No box that stands on the floor within half a metre of the circle.
  !brushes.some(
    b =>
      b.max[1] > 0 &&
      Math.hypot(Math.max(b.min[0] - x, x - b.max[0], 0), Math.max(b.min[2] - z, z - b.max[2], 0)) <
        r + 0.5,
  ) &&
  [0, 1, 2, 3, 4].every(k => {
    const [u, v] = k ? [x + r * Math.cos(k * 1.57), z + r * Math.sin(k * 1.57)] : [x, z];
    return (
      Math.abs(u - C[0]) <= C[0] - 0.5 &&
      Math.abs(v - C[2]) <= C[2] - 0.5 &&
      brushes.some(
        b => b.max[1] == 0 && u > b.min[0] && u < b.max[0] && v > b.min[2] && v < b.max[2],
      )
    );
  });

/** The arena's craters, [x, z, radius, its number]: ARENA.count of them at most, as many on each half. */
export const pocks = (def: WorldDef): number[][] => {
  const g = craterOf(def).rift;
  const land = { relief: def.relief && raise(def.relief) } as World;
  /** Whether the relief is level, at 0, under the whole circle: 32 points round it, and on circles within it closer than the lattice's squares. */
  const level = (x: number, z: number, r: number) => {
    for (let q = r; q > 0; q -= 0.9) {
      for (let k = 0; def.relief && k < 32; k++) {
        const a = (k * TAU) / 32;
        if (ground(land, x + q * Math.cos(a), z + q * Math.sin(a)) !== 0) {
          return false;
        }
      }
    }
    return true;
  };
  const o0 = craterOf(def).scatter ?? 0;
  const out: number[][] = [];
  const half = [0, 0];
  // The largest first, while there is room; a size that finds none is left out.
  for (let n = 0, k = 0; n < ARENA.count; n++) {
    const r = CRATER_MIN + (ARENA.max - CRATER_MIN) * (1 - (n + 0.5) / ARENA.count) ** ARENA.rare;
    const reach = ARENA.reach * r;
    for (const end = k + ARENA.tries; k < end; k++) {
      const h = (a: number) => hash(k + o0, a, 61);
      const [x, z] = [W * h(1), Z * h(2)];
      const side = +(z > C[2]);
      if (
        half[side] < ARENA.count / 2 &&
        (!def.relief || ground(land, x, z) === 0) &&
        // Not by the rille's lips: the mounds' sills are there.
        Math.abs(z - C[2]) >= 24 &&
        // Clusters and clear zones: where a slow noise is high.
        noise(x / ARENA.zone + 9, z / ARENA.zone + 9, 62 + o0) > ARENA.clear &&
        !out.some(([a, b, c]) => Math.hypot(x - a, z - b) < ARENA.reach * (r + c)) &&
        !(def.rovers ?? []).some(([a, , b]) => Math.hypot(x - a, z - b) < 6 + reach) &&
        level(x, z, reach) &&
        // Nor on the rift's squares.
        ![-1, 0, 1].some(a =>
          [-1, 0, 1].some(b =>
            rifted(4 * Math.floor((x + a * reach) / 4), 4 * Math.floor((z + b * reach) / 4), g),
          ),
        ) &&
        bare(def, x, z, reach)
      ) {
        half[side]++;
        out.push([x, z, r, k++]);
        break;
      }
    }
  }
  return out;
};

/**
 * The arena's craters (pocks()), drawn on the level floor: no hole, for they are not collided with,
 * but a lip of some centimetres and the slopes of a bowl in the normals. Out of round by a slow
 * noise of the bearing, fresh or worn, the last ring the floor's own normal and tone: no edge shows.
 */
export const craters = (o: number[], def: WorldDef) => {
  const [sx, sy, sz] = def.sun.dir;
  for (const [x, z, r, k] of pocks(def)) {
    const columns = Math.round(clamp(r * ARENA.columns, 32, 56));
    const fresh = 0.25 + 0.75 * hash(k, 5, 61);
    const steep = 0.3 + 0.6 * fresh;
    const lip = Math.min(0.05 + 0.03 * r, 0.14);
    // The shadow: the rim's disc over itself moved sunward (glsl.ts ct()).
    const moved = (2 * sy) / (sx * sx + sz * sz) / steep;
    const rows = Array.from({ length: columns }, (_, j) => {
      const a = (j * TAU) / columns;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      // A noise round the crater, without a seam; `n` lumps or so on its way round.
      const round = (n: number, seed: number) =>
        noise((c * n) / 4 + 32, (s * n) / 4 + 32, seed + k) - 0.5;
      const f = 1 + 0.2 * round(4, 200) + 0.05 * round(12, 300);
      const high = lip * (0.8 + 0.8 * round(6, 400));
      const ray = 0.5 + ease(2 * round(16, 500) + 0.5);
      const streak = round(20, 600);
      return ARENA.rings.map((q, i) => {
        const last = i === ARENA.rings.length - 1;
        // 1 on the rim and in it, 0 at the last ring.
        const e = clamp((ARENA.rings.at(-1)! - q) / (ARENA.rings.at(-1)! - 1)) ** 3;
        const out = ease(span(q, 1 - ARENA.rim, 1 + ARENA.rim));
        const slope =
          steep * (q * (1 - out) - 0.8 * e * out) * (1 + 0.5 * streak * +(q > 0.5 && q < 1));
        const lit = clamp(slope * -(c * sx + s * sz), 0, 0.4);
        const dark =
          (1 - out) *
          (1 -
            ease(
              span(
                Math.hypot(q * c - moved * sx, q * s - moved * sz),
                1 - 2 * ARENA.rim,
                1 + ARENA.rim,
              ),
            ));
        const tone = last
          ? 1
          : (1 - 0.5 * dark) *
            (1 + lit + (0.18 + 0.22 * fresh) * e * out * ray - 0.1 * fresh * (1 - out));
        const m = Math.hypot(slope, 1);
        // Round again at the last ring, within what was found level.
        const at = q * r * (f + (1 - f) * span(q, 1, ARENA.rings.at(-1)!));
        const [u, v] = [x + c * at, z + s * at];
        const y = 0.014 + high * (q < 1 ? q ** 4 : e);
        return [
          u,
          y,
          v,
          last ? 0 : (-slope * c) / m,
          last ? 1 : 1 / m,
          last ? 0 : (-slope * s) / m,
          u,
          v,
          TEX.STONE,
          tone,
        ];
      });
    });
    rows.forEach((a, j) => {
      const b = rows[(j + 1) % columns];
      for (let i = 0; i < a.length - 1; i++) {
        // The first ring is the middle: one triangle a column there.
        if (i) {
          o.push(...a[i], ...b[i + 1], ...b[i]);
        }
        o.push(...a[i], ...a[i + 1], ...b[i + 1]);
      }
    });
  }
};
