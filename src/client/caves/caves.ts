// The caves' scenery (shared/caves/, docs/CAVES.md), loaded with its own chunk: the skin of rock over the brushes
// (skin.ts), lit once at load (light.ts), and what grows and lies on it (dress/).
import { carving, hash, spanAt } from '../../shared/caves/layout';
import { TINTS } from '../../shared/caves/map.data';
import { TEX } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { palette } from '../render/level';
import { createSteps, laySteps } from '../render/detail/steps';
import type { Decor } from '../render/scene';
import { NEAR, SKIN, TILE } from './data';
import type { Tint } from './data';
import { dress } from './dress';
import { createLights, lampsOf, litOf } from './light';
import { noise3, reliefOf, skinOf } from './skin';
import { layRoof } from '../xeno/hang/roof';

/** The rock's tint at a point facing up by `up`. */
const tintOf = (x: number, y: number, z: number, up: number): Tint => {
  // Ragged at the edges, a triangle here and there on the other side.
  const n =
    noise3(x, y, z, 5, 21) +
    0.45 * noise3(x, y, z, 1.4, 22) +
    0.35 * (hash(Math.round(x * 16), Math.round(y * 16), Math.round(z * 16)) - 0.5);
  // The stream's bed and the chasm's bottom are wet.
  if ((y < 1.2 && z < -6 && z > -40) || (y < -3 && z > 14 && z < 34)) {
    return up > 0.5 || n > 0.1 ? 'wet' : 'dark';
  }
  if (x > -17 && x < 9 && z > -11 && z < 15 && y > 16 && y < 25) {
    return n > -0.15 ? 'nest' : 'dark';
  }
  if (up > 0.6 && n > 0.28) {
    return 'film';
  }
  if (up > 0.6) {
    return n < -0.3 ? 'rock' : 'warm';
  }
  return up < -0.5 ? (n > 0.3 ? 'rock' : 'dark') : n > 0.45 ? 'pale' : n > -0.25 ? 'rock' : 'dark';
};

/** A point of the rock as it is drawn: its place, how it faces, its light and how far its texture's lines wander. */
interface Rock {
  p: Vec3;
  n: Vec3;
  l: number;
  warp: number[];
}

/** A point of the skin broken in facets (reliefOf()): moved, leant, darker in a crack. */
const broken = (p: Vec3, m: Vec3, light: number): Rock => {
  const l = Math.hypot(...m) || 1;
  const n = m.map(v => v / l) as Vec3;
  const [big, small] = [reliefOf(...p, SKIN.facet, 1), reliefOf(...p, SKIN.flake, 2)];
  const floor = n[1] > 0.7;
  const roof = Math.max(0, -n[1] - 0.5) * 2;
  const k = floor ? 0.45 : 1;
  const out =
    SKIN.chip * k * (0.7 * big.out + 0.3 * small.out) - SKIN.roof * roof * Math.max(0, -big.out);
  const lean = [0, 1, 2].map(
    i => n[i] + k * (SKIN.lean * big.lean[i] + SKIN.leanSmall * small.lean[i]),
  ) as Vec3;
  const t = Math.hypot(...lean) || 1;
  const warp = [noise3(...p, 7, 31) * 0.8, noise3(...p, 7, 32) * 0.8];
  return {
    p: p.map((v, i) => v + n[i] * out) as Vec3,
    n: lean.map(v => v / t) as Vec3,
    l: Math.min(1.9, light * (1 - SKIN.dark * k * Math.max(big.crack, 0.6 * small.crack))),
    warp,
  };
};

/** The scenery, a part at a time, a yield between two (tasks.ts drive()). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const world = build(def);
  const pal = palette(world);
  const tints = Object.fromEntries(
    Object.entries(TINTS).map(([k, t]) => [k, pal.findIndex(p => `${p}` === `${t}`)]),
  ) as Record<Tint, number>;
  const slot = (t: Tint) => tints[t];
  yield;
  const { at, n, quads } = yield* skinOf(carving());
  const lamps = lampsOf();
  const lit = litOf(world, lamps);
  const light = new Float32Array(at.length / 3);
  const v3 = (a: Float32Array, i: number): Vec3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
  for (let i = 0; i < light.length; i++) {
    light[i] = lit(v3(at, i), v3(n, i));
    if (i % 1500 === 1499) {
      yield;
    }
  }
  // By tile, so that a run of the vertices is a place (render/cells.ts).
  const tiles = new Map<string, number[]>();
  /** The list of the tile a point is in. */
  const tile = ([x, y, z]: Vec3) => {
    const k = `${Math.floor(y / 15)},${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
    let t = tiles.get(k);
    if (!t) {
      tiles.set(k, (t = []));
    }
    return t;
  };
  // A passage's rock is cut finer than a hall's; a side both share stays straight, so that no gap opens.
  const fine = Float32Array.from(light, (_, i) => {
    const [x, y, z] = v3(at, i);
    const [a, b, c] = v3(n, i);
    const s = spanAt(x + a * 0.4, y + b * 0.4, z + c * 0.4);
    return s && s[1] - s[0] < SKIN.fine && y < s[0] + 5 ? 1 : 0;
  });
  yield;
  for (let q = 0; q < quads.length; q += 4) {
    const ids = [0, 1, 2, 3].map(e => quads[q + e]);
    const cut = ids.some(i => fine[i]) ? 2 : 1;
    const corner = ids.map(i => ({ p: v3(at, i), n: v3(n, i), l: light[i], f: fine[i] }));
    const whole = corner.map(c => broken(c.p, c.n, c.l));
    /** The rock at (a, b) of the face, 0 to 1 each way: on the straight line between moved corners where a coarse face may meet it. */
    const spot = (a: number, b: number): Rock => {
      const k = [(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b];
      const one = k.indexOf(1);
      if (one >= 0) {
        return whole[one];
      }
      const sum = (f: (i: number) => number) => k.reduce((t, w, i) => t + w * f(i), 0);
      const mix = (f: (i: number) => Vec3) => [0, 1, 2].map(m => sum(i => f(i)[m])) as Vec3;
      const r = broken(
        mix(i => corner[i].p),
        mix(i => corner[i].n),
        sum(i => corner[i].l),
      );
      return k.every((w, i) => !w || corner[i].f) ? r : { ...r, p: mix(i => whole[i].p) };
    };
    const grid = Array.from({ length: (cut + 1) ** 2 }, (_, i) =>
      spot((i % (cut + 1)) / cut, Math.floor(i / (cut + 1)) / cut),
    );
    const mid = [0, 1, 2].map(k => corner.reduce((s, c) => s + c.p[k] / 4, 0)) as Vec3;
    const face = [0, 1, 2].map(k => corner.reduce((s, c) => s + c.n[k] / 4, 0));
    const [ax, ay, az] = face.map(Math.abs);
    const [u, v] = ay > ax && ay > az ? [0, 2] : ax > az ? [2, 1] : [0, 1];
    const out = tile(mid);
    let w = 0;
    for (let b = 0; b < cut; b++) {
      for (let a = 0; a < cut; a++) {
        const o = b * (cut + 1) + a;
        const ring = [o, o + 1, o + cut + 2, o, o + cut + 2, o + cut + 1];
        for (let e = 0; e < 6; e++) {
          const { p, n: m, l, warp } = grid[ring[e]];
          if (e % 3 === 0) {
            const c = [0, 1, 2].map(
              k => (p[k] + grid[ring[e + 1]].p[k] + grid[ring[e + 2]].p[k]) / 3,
            ) as Vec3;
            w = 2 * tints[tintOf(...c, face[1])];
          }
          // The texture's lines wander, so that its 2 m never shows.
          out.push(...p, ...m, p[u] * 1.1 + warp[0], p[v] * 1.1 + warp[1], TEX.STONE, w + l);
        }
      }
    }
    if (q % 4000 === 0) {
      yield;
    }
  }
  const steps = createSteps(NEAR.tile);
  yield* dress({ at, n, light, lamps, slot, tile: steps.at });
  yield;
  const land: number[] = [];
  for (const k of [...tiles.keys()].sort()) {
    for (const f of tiles.get(k)!) {
      land.push(f);
    }
  }
  yield;
  // What the brood's claws hold (xeno/hang/).
  layRoof(land);
  yield;
  return { land, sky: [], dressing: laySteps(steps, NEAR), lamps: createLights(lamps) };
}
