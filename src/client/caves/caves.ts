// The caves' scenery (shared/caves/, docs/CAVES.md), loaded with its own chunk: the skin of rock over the brushes
// (skin.ts), lit once at load (light.ts), and what grows and lies on it (dress/).
import { carving, spanAt } from '../../shared/caves/layout';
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
import { createDead } from './dead';
import { dress } from './dress';
import { createLights, lampsOf, litOf } from './light';
import { CAVES_SHADER } from './rock/glsl';
import { MOSS, POOL } from './rock/data';
import { createPools } from './rock/pools';
import type { Pool } from './rock/pools';
import { streamOf } from './rock/stream';
import { reliefOf, skinOf } from './skin';
import { grain } from '../seraph/grain';

/** A point of the rock as it is drawn: its place, how it faces, its light, how deep in a pool and how mossy it is (rock/glsl.ts). */
interface Rock {
  p: Vec3;
  n: Vec3;
  l: number;
  pool: number;
  moss: number;
}

/** A point of the skin broken in facets (reliefOf()): moved, leant, darker in a crack. */
const broken = (p: Vec3, m: Vec3, light: number, pool: number, moss: number): Rock => {
  const l = Math.hypot(...m) || 1;
  const n = m.map(v => v / l) as Vec3;
  const [big, small] = [reliefOf(...p, SKIN.facet, 1), reliefOf(...p, SKIN.flake, 2)];
  const floor = n[1] > 0.7;
  const roof = Math.max(0, -n[1] - 0.5) * 2;
  // A pool lies on a flat floor.
  const k = (floor ? 0.45 : 1) * (1 - POOL.flat * Math.min(1, pool));
  const out =
    SKIN.chip * k * (0.7 * big.out + 0.3 * small.out) - SKIN.roof * roof * Math.max(0, -big.out);
  const lean = [0, 1, 2].map(
    i => n[i] + k * (SKIN.lean * big.lean[i] + SKIN.leanSmall * small.lean[i]),
  ) as Vec3;
  const t = Math.hypot(...lean) || 1;
  return {
    p: p.map((v, i) => v + n[i] * out) as Vec3,
    n: lean.map(v => v / t) as Vec3,
    l: Math.min(1.9, light * (1 - SKIN.dark * k * Math.max(big.crack, 0.6 * small.crack))),
    pool,
    moss,
  };
};

/** The scenery, a part at a time, a yield between two (tasks.ts drive()). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const world = build(def);
  const pal = palette(world);
  const slot = (t: Tint) => pal.findIndex(p => `${p}` === `${TINTS[t]}`);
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
  const steps = createSteps(NEAR.tile);
  const pools: Pool[] = [];
  // Two floors one over the other are two tiles, the upper one put aside: the rock hides one from the other.
  const at3 = ([x, y, z]: Vec3) =>
    steps.at(x, z + 40 * NEAR.tile * Math.floor((y + 10) / NEAR.floor));
  yield* dress({ at, n, light, lamps, slot, tile: at3, pools });
  yield;
  // What each point of the skin carries beside its light.
  const deep = createPools(pools);
  const mossy = lamps.filter(l => l.glow.kind === 'moss');
  const pool = Float32Array.from(light, (_, i) => (n[i * 3 + 1] > 0.6 ? deep(v3(at, i)) : 0));
  const moss = Float32Array.from(light, (_, i) => {
    const p = v3(at, i);
    return mossy.reduce(
      (k, { foot }) =>
        Math.max(k, 1 - Math.hypot(foot[0] - p[0], foot[1] - p[1], foot[2] - p[2]) / MOSS.reach),
      0,
    );
  });
  yield;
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
  const stone = 2 * slot('rock');
  for (let q = 0; q < quads.length; q += 4) {
    const ids = [0, 1, 2, 3].map(e => quads[q + e]);
    const cut = ids.some(i => fine[i]) ? 2 : 1;
    const corner = ids.map(i => ({
      p: v3(at, i),
      n: v3(n, i),
      l: light[i],
      f: fine[i],
      pool: pool[i],
      moss: moss[i],
    }));
    const whole = corner.map(c => broken(c.p, c.n, c.l, c.pool, c.moss));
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
        sum(i => corner[i].pool),
        sum(i => corner[i].moss),
      );
      return k.every((w, i) => !w || corner[i].f) ? r : { ...r, p: mix(i => whole[i].p) };
    };
    const grid = Array.from({ length: (cut + 1) ** 2 }, (_, i) =>
      spot((i % (cut + 1)) / cut, Math.floor(i / (cut + 1)) / cut),
    );
    const mid = [0, 1, 2].map(k => corner.reduce((s, c) => s + c.p[k] / 4, 0)) as Vec3;
    const out = tile(mid);
    for (let b = 0; b < cut; b++) {
      for (let a = 0; a < cut; a++) {
        const o = b * (cut + 1) + a;
        const ring = [o, o + 1, o + cut + 2, o, o + cut + 2, o + cut + 1];
        for (let e = 0; e < 6; e++) {
          const { p, n: m, l, pool: k, moss: g } = grid[ring[e]];
          out.push(...p, ...m, k, g, TEX.ROCK, stone + l);
        }
      }
    }
    if (q % 4000 === 0) {
      yield;
    }
  }
  const sea = yield* streamOf(lit);
  yield;
  const land: number[] = [];
  for (const k of [...tiles.keys()].sort()) {
    for (const f of tiles.get(k)!) {
      land.push(f);
    }
  }
  yield;
  return {
    land,
    sky: [],
    sea,
    dressing: laySteps(steps, NEAR),
    lamps: createLights(lamps),
    grain: grain(),
    laid: createDead(def.caves!.finds),
    shader: CAVES_SHADER,
  };
}
