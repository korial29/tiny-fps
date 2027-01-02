// The landing's scenery (docs/ASSAULT.md, the user, 2026-12-19), drawn by Landfall's chunk when its
// map has WorldDef.assault (landfall/landfall.ts): Landfall's sand and sea from the relief (shore.ts),
// its granite, palms and palette; the landing's own cover, seawall, casemates, trench and command
// post, every piece round or bevelled (the user: no cubes or boxes on this map).
import { hash } from '../../shared/maths/hash';
import {
  ARC_HIGH,
  ARCS,
  BOULDERS,
  HEDGEHOGS,
  arcLine,
  arcSteps,
} from '../../shared/beachhead/cover';
import { FRAME } from '../../shared/beachhead/frame';
import { gy } from '../../shared/beachhead/ground';
import { deckAt, NEST_RUNS } from '../../shared/beachhead/nests';
import { GROVE } from '../../shared/beachhead/level';
import { FERNS } from '../../shared/beachhead/flora';
import type { WorldDef } from '../../shared/world';
import { FOREST_GLSL } from '../foliage/layers';
import { fern } from '../jungle/models';
import { bush } from './bush';
import { marram } from './marram';
import { mound } from '../jungle/mound';
import { flowers } from '../foliage/flower';
import { tiled } from '../render/detail/tiles';
import { GRASS_TILE } from '../landfall/constants';
import { STRIDE } from '../mesh';
import { planter } from '../palms/build';
import { BARK_PIXEL, FERN_BLADE, FERN_VEINS, PALM_INSTANCE } from '../palms/glsl';
import { LEAVES } from '../palms/leaves';
import type { Crests } from '../emblem/crests';
import type { Decor } from '../render';
import type * as Storm from '../weather/downpour';
import { drawnLayers } from '../landfall/drawn';
import { GRANITE } from '../landfall/granite';
import { BEACH_SHADER } from '../landfall/shader';
import { lagoon, shore } from '../landfall/shore';
import { bargeDrawer, warmBarges } from '../assault/barge/draw';
import { gabion, jersey } from './barrier';
import { bannersOf } from './banners';
import { bunkerTufts, casemates } from './casemate/index';
import { formwork } from './casemate/texture';
import { cliffs } from './cliff';
import { boulder, scree } from './scree';
import { frigate } from './frigate/index';
import { headlands } from './heads';
import { hedgehog } from './hedgehog';
import { post } from './post';
import { sandstone } from './rock/texture';
import { seawall } from './seawall';
import { overHill } from './hill/ground';
import { mow } from './hill/turf-texture';
import { tufts } from './hill/tufts';
import { trenches } from './trench/index';
import { wear } from './trench/panel-texture';
import { churn } from './trench/soil-texture';
import { casting, overLip } from './unseen';
import { together, wires } from './wire/index';

/** The beach's cover: hedgehogs, concrete barriers, boulders; and the trench's gabion rims. */
const cover = (): number[] => {
  const o: number[] = [];
  HEDGEHOGS.forEach((h, s) => hedgehog(o, h, gy, s));
  // Concrete barriers on the beach, gabions on the trench's rims (the user, 2026-12-21: no sandbags).
  ARCS.forEach((a, s) => jersey(o, arcLine(a, arcSteps()), ARC_HIGH, gy, s));
  NEST_RUNS.forEach(({ line, high }, s) => gabion(o, line, high, deckAt, 500 + s));
  BOULDERS.forEach(b => boulder(o, b));
  headlands(o);
  scree(o);
  return o;
};

/** Palms where nobody goes: on the headlands and behind the rear's wall, the beach's look round the fight; and the hill's. */
const palms = () => {
  const p = planter();
  const spots: [number, number][] = [];
  // In small dense thickets, as on the dune (the user, 2026-12-22): a few palms close round each middle.
  const thicket = (x: number, z: number, n: number, seed: number) => {
    for (let k = 0; k < n; k++) {
      const h = (c: number) => hash(seed, k, 97 + c);
      const [a, d] = [2 * Math.PI * h(0), 6.5 * Math.sqrt(h(1))];
      spots.push([x + d * Math.cos(a), z + d * Math.sin(a)]);
    }
  };
  for (let i = -2; i < 4; i++) {
    const h = (k: number) => hash(i, k, 96);
    thicket(40 + 28 * i + 10 * h(1), -11 - 5 * h(2), 11, 2 * i + 40 * +(i < 0));
    thicket(40 + 28 * i + 10 * h(3), FRAME.wide + 11 + 5 * h(4), 11, 2 * i + 1 + 40 * +(i < 0));
  }
  for (let i = 0; i < 3; i++) {
    const h = (k: number) => hash(i, k, 98);
    thicket(FRAME.rear + 9 + 8 * h(1), 15 + 40 * i + 10 * h(2), 11, 20 + i);
  }
  // The palms of the dune's thickets (shared/beachhead/flora.ts), each trunk solid, leaning a little.
  for (const [x, z, size, s, r] of GROVE.palms) {
    const lean = 0.5 + 1.6 * hash(s, 1, 133);
    const down = x < FRAME.crest ? -1 : 1;
    p.add(
      x,
      gy(x, z),
      z,
      r,
      9100 + s,
      1,
      down * lean + hash(s, 2, 133) - 0.5,
      2 * hash(s, 3, 133) - 1,
      size,
    );
  }
  spots.forEach(([x, z], s) => {
    const lean = 0.6 + 2 * hash(s, 1, 99);
    p.add(
      x,
      gy(x, z),
      z,
      0.26,
      9000 + s,
      2,
      lean * (2 * hash(s, 2, 99) - 1),
      lean * (2 * hash(s, 3, 99) - 1),
    );
  });
  return p.done();
};

/**
 * The dune's ferns (shared/beachhead/flora.ts), in clumps and under the thickets' palms: ferns and
 * banana plants, a clump of flowers by one in four, drawn as Landfall's undergrowth is: in tiles near
 * the eye (Decor.grass), their far shapes and blocks first to GRASS_FAR (Decor.grassFar), and before
 * those their blocks alone to DUNE_FAR (Decor.grassDistant), the dune as the barges see it.
 */
const undergrowth = (def: WorldDef) => {
  // The sand's colour at the stand-ins' feet (shore.ts reads the same palette).
  const sand = def.cove?.sand[0] ?? [0.6, 0.56, 0.47];
  const [brush, low, stand]: number[][] = [[], [], []];
  for (const [x, z, big, s, lit] of GROVE.ferns) {
    const y = gy(x, z);
    const from = brush.length;
    // Seen from the beach, the way down the hill.
    mound(low, x, y, z, s, [-1, 0], big ? 1.25 : 1);
    // From the barges and the plateau alike past GRASS_FAR: every side, no leaf to flicker.
    bush(stand, x, y, z, s, big ? 1.25 : 1, sand);
    fern(brush, x, y, z, s, big, big ? 6 : 7, big ? 8 : 4, low);
    if (!lit) {
      // Under a thicket's palms (flora.ts FERNS): darker, its banana plants taller.
      const grow = big ? FERNS.tall : 1;
      for (let i = from; i < brush.length; i += STRIDE) {
        brush[i] = x + (brush[i] - x) * grow;
        brush[i + 1] = y + (brush[i + 1] - y) * grow;
        brush[i + 2] = z + (brush[i + 2] - z) * grow;
        for (const c of [6, 7, 9]) {
          brush[i + c] *= FERNS.under;
        }
      }
    }
    if (hash(s, 5, 139) < 0.25) {
      flowers(brush, x + 0.5, gy(x + 0.5, z), z + 0.4, s + 1, low);
    }
  }
  // The marram dotted over the sand: thin blades near the eye, a fan of spikes to GRASS_FAR (marram.ts).
  for (const [x, z, s] of GROVE.marram) {
    marram(brush, low, x, gy(x, z) - 0.05, z, s);
  }
  for (const [x, y, z, s] of bunkerTufts()) {
    marram(brush, low, x, y - 0.05, z, s);
  }
  tufts(brush);
  const [far, distant] = [tiled(low, GRASS_TILE), tiled(stand, GRASS_TILE)];
  return {
    grass: distant.concat(far, tiled(brush, GRASS_TILE)),
    grassFar: far.length / STRIDE,
    grassDistant: distant.length / STRIDE,
  };
};

export function* beachhead(
  def: WorldDef,
  crests: Crests = [[], []],
  storm?: typeof Storm,
): Generator<undefined, Decor, undefined> {
  const land = cover();
  yield;
  const works = seawall().concat(casemates(), post());
  yield;
  const earthworks = trenches(def.sun.dir);
  yield;
  const dressing = together(earthworks, wires(def.assault?.wires ?? []));
  yield;
  const rocks = cliffs();
  yield;
  // The barges' kits, built while the match loads (the 2026-12-19 rule): drawn each frame after.
  warmBarges(def.assault?.barges.length ?? 0);
  yield;
  const held = bannersOf(crests);
  yield;
  const { grass, grassFar, grassDistant } = undergrowth(def);
  // A copy: shore.ts keeps its own, the beach's.
  const sand = overHill(shore(def).slice());
  yield;
  return {
    land: land.concat(works, rocks, frigate()),
    dressing,
    sky: [],
    layers: mow(wear(churn(formwork(sandstone(drawnLayers()))))),
    glass: [],
    rock: GRANITE,
    grass,
    grassFar,
    grassDistant,
    instances: palms(),
    instanced: PALM_INSTANCE,
    fade: FERN_BLADE,
    leaves: LEAVES,
    forest: FOREST_GLSL + BARK_PIXEL + FERN_VEINS,
    blazes: [],
    sand,
    sunlit: { casts: casting(sand.length / STRIDE), seen: () => true },
    run: 24,
    sight: overLip,
    sea: storm ? [] : lagoon(def),
    smoke: [],
    shader: BEACH_SHADER,
    barges: bargeDrawer,
    held,
    // Its storm (the user, 2026-12-31): the light, the sky, the sea and the rain, over Landfall's.
    ...storm?.storm(def),
  };
}
