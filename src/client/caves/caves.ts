// The caves' scenery (shared/caves/, docs/CAVES.md), loaded with its own chunk: the skin of rock over the brushes
// (skin.ts), lit once at load (light.ts), and what grows and lies on it (dress/).
import { carving } from '../../shared/caves/layout';
import type { CavesWire } from '../../shared/caves/state';
import type { CavesDef } from '../../shared/caves/types';
import { TINTS } from '../../shared/caves/map.data';
import { TEX } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { palette } from '../render/level';
import { createSteps, laySteps } from '../render/detail/steps';
import { FOLD_GLSL } from '../guards/going/fold';
import type { Decor } from '../render/scene';
import { NEAR, RUN, SKIN, TILE } from './data';
import type { Tint } from './data';
import { createDead } from './dead';
import { prizeLit } from './dead/prize';
import { GREEN, SHAFTS, dayOf } from './day/data';
import { fliesOf } from './day/flies';
import { createBubbles } from './dive/bubbles';
import { sheetsOf } from './dive/sheets';
import { SWAY_GLSL } from './dive/sway';
import { drowned } from './flow/stretch';
import { dress } from './dress';
import { createLights, lampsOf, litOf } from './light';
import { CAVES_SHADER } from './rock/glsl';
import { MOSS, POOL } from './rock/data';
import { lawnOf } from './rock/lawn';
import { createPools } from './rock/pools';
import type { Pool } from './rock/pools';
import { streamOf } from './rock/stream';
import { noise3, reliefOf, skinOf } from './skin';
import { grain } from '../seraph/grain';
import { createDen } from '../sfx/caves';
import { createHang } from '../xeno/hang/hang';
import { rockOver } from '../xeno/hang/rock';
import { layRoof } from '../xeno/hang/roof';
import { warmBodies } from './cast/bodies';
import { warmScenes } from './cast/warm';
import { createEggs } from './eggs';
import { createSight, regionAt, regions } from './sight';
import { sunlit } from './sight/sun';
import { createRockfall } from './rockfall';
import { createCall } from './call';
import { createStage } from './scene';
import { part as chief } from '../guards/chief';
import { createEnergy } from '../guards/energy';
import { led } from '../guards/led';
import { createStand, readyShip } from './ship/stand';
import { drawSupplies } from './supplies';

/** What the rest of the page plays of the caves, reached through `cavesKit` (kit.ts). */
export const part = {
  createCall,
  createDen,
  createHang,
  createStage,
  readyShip,
  rockOver,
  warmBodies,
  warmScenes,
};
export type CavesPart = typeof part;

/** Gives the guards their chief, met here alone (guards/led.ts). */
export const lead = (): void => led(chief);

const isLeaving = (def: CavesDef, now?: CavesWire) =>
  def.scenes[now?.scene ?? -1]?.kind === 'leave';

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

/**
 * The light evened over the rock, `passes` times, each point half the mean of those beside it: worked out every half
 * metre with rock in the way or not, it went from lit to dark along the faces' edges (2026-12-28).
 */
const smoothed = (light: Float32Array, quads: Uint32Array, passes: number) => {
  const [sum, count] = [new Float32Array(light.length), new Uint8Array(light.length)];
  for (let k = 0; k < passes; k++) {
    sum.fill(0);
    count.fill(0);
    for (let q = 0; q < quads.length; q += 4) {
      for (let e = 0; e < 4; e++) {
        const [a, b] = [quads[q + e], quads[q + ((e + 1) % 4)]];
        sum[a] += light[b];
        sum[b] += light[a];
        count[a]++;
        count[b]++;
      }
    }
    for (let i = 0; i < light.length; i++) {
      light[i] += 0.6 * (sum[i] / (count[i] || 1) - light[i]);
    }
  }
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
  smoothed(light, quads, SKIN.even);
  yield;
  regions();
  yield;
  const steps = createSteps(NEAR.tile);
  const pools: Pool[] = [];
  // Two floors one over the other are two tiles, and so are two of the air's regions side by side: the rock hides one from
  // the other (sight/).
  const at3 = (p: Vec3) =>
    steps.at(p[0], p[2], 1000 * Math.floor((p[1] + 10) / NEAR.floor) + regionAt(p));
  yield* dress({ at, n, light, lamps, slot, tile: at3, pools });
  yield;
  // What each point of the skin carries beside its light.
  const deep = createPools(pools);
  const mossy = lamps.filter(l => l.glow.kind === 'moss');
  const pool = Float32Array.from(light, (_, i) => (n[i * 3 + 1] > 0.6 ? deep(v3(at, i)) : 0));
  const moss = Float32Array.from(light, (_, i) => {
    const p = v3(at, i);
    // Under the daylight in patches, more as he nears it.
    const day = dayOf(p);
    const green = day && GREEN * day * (0.75 + 0.9 * noise3(...p, 3.2, 43));
    return mossy.reduce(
      (k, { foot }) =>
        Math.max(k, 1 - Math.hypot(foot[0] - p[0], foot[1] - p[1], foot[2] - p[2]) / MOSS.reach),
      green,
    );
  });
  yield;
  // By tile, so that a run of the vertices is a place (render/cells.ts).
  const tiles = new Map<string, number[]>();
  /** The list of the tile a point is in. */
  const tile = ([x, y, z]: Vec3, out: Vec3) => {
    // The air it faces, half a metre off.
    const on = regionAt([x + out[0] / 2, y + out[1] / 2, z + out[2] / 2]);
    const k = `${Math.floor(y / 15)},${on},${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
    let t = tiles.get(k);
    if (!t) {
      tiles.set(k, (t = []));
    }
    return t;
  };
  const [stone, sunk] = [2 * slot('rock'), 2 * slot('sunk')];
  // Half-metre faces everywhere: what is finer is the shader's (rock/glsl.ts; 2026-12-28, cut in four in the
  // passages before it, 840 000 vertices nobody could tell from these).
  const points: (Rock | undefined)[] = [];
  const point = (i: number): Rock =>
    (points[i] ??= broken(v3(at, i), v3(n, i), light[i], pool[i], moss[i]));
  for (let q = 0; q < quads.length; q += 4) {
    const ring = [0, 1, 2, 0, 2, 3].map(e => point(quads[q + e]));
    const [a, c] = [ring[0].p, ring[2].p];
    const out = tile(a.map((v, k) => (v + c[k]) / 2) as Vec3, v3(n, quads[q]));
    // One tint a face (mesh.ts), its middle's.
    const tint = drowned(a.map((v, k) => (v + c[k]) / 2)) ? sunk : stone;
    for (const { p, n: m, l, pool: k, moss: g } of ring) {
      // A lawn goes where a pool would, under zero (rock/glsl.ts); water stays water.
      const grass = k > 0 || m[1] < 0.4 ? 0 : lawnOf(p);
      out.push(...p, ...m, grass ? -grass : k, g, TEX.ROCK, tint + l);
    }
    if (q % 8000 === 0) {
      yield;
    }
  }
  const sea = yield* streamOf(lit);
  sea.push(...sheetsOf(lit));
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
  // The wall of eggs across the nest's way out (eggs/).
  const eggs = createEggs(world, slot);
  yield;
  // The rock that shuts the gorge behind him (rockfall/).
  const rock = yield* createRockfall(slot, lit);
  yield;
  const bubbles = createBubbles();
  const [dead, stand] = [createDead(def.caves!.finds), createStand(def.caves!.ship)];
  return {
    land,
    sky: [],
    sea,
    smoke: fliesOf(lamps),
    dressing: laySteps(steps, NEAR, createSight),
    run: RUN,
    sight: createSight,
    sunlit: sunlit(),
    // The sun's two, not the crystals' in the water.
    wells: SHAFTS.slice(0, 2),
    lamps: eggs.lit(prizeLit(createLights(lamps))),
    weak: {
      ...eggs,
      pieces(...now) {
        eggs.pieces(...now);
        rock(...now);
      },
    },
    grain: grain(),
    laid: (out, pieces, eye, t, now, set) => {
      dead(out, pieces, eye, t, now, set);
      drawSupplies(out, def.caves!.supplies, eye, t, now, set);
      bubbles(out, eye, t);
      stand(out, pieces, eye, t, now, set, isLeaving(def.caves!, now));
    },
    shader: CAVES_SHADER,
    lasers: createEnergy,
    crowd: SWAY_GLSL + FOLD_GLSL,
  };
}
