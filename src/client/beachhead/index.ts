// The landing's scenery (docs/ASSAULT.md, the user, 2026-12-19), drawn by Landfall's chunk when its
// map has WorldDef.assault (landfall/landfall.ts): Landfall's sand and sea from the relief (shore.ts),
// its granite, palms and palette; the landing's own cover, seawall, casemates, trench and command
// post, every piece round or bevelled (the user: no cubes or boxes on this map).
import { hash } from '../../shared/maths/hash';
import { ARCS, BAG, BOULDERS, HEDGEHOGS, arcLine, arcSteps } from '../../shared/beachhead/cover';
import { FRAME } from '../../shared/beachhead/frame';
import { gy } from '../../shared/beachhead/ground';
import { HEADLANDS, PARADOS_RUNS, PARAPET_RUNS, parapetLine } from '../../shared/beachhead/works';
import type { WorldDef } from '../../shared/world';
import { FOREST_GLSL } from '../foliage/layers';
import { rock } from '../jungle/rocks';
import { planter } from '../palms/build';
import { BARK_PIXEL, FERN_BLADE, FERN_VEINS, PALM_INSTANCE } from '../palms/glsl';
import { LEAVES } from '../palms/leaves';
import type { Decor } from '../render';
import { drawnLayers } from '../landfall/drawn';
import { GRANITE } from '../landfall/granite';
import { BEACH_SHADER } from '../landfall/shader';
import { lagoon, shore } from '../landfall/shore';
import { bargeDrawer, warmBarges } from '../assault/barge/draw';
import { gabion, jersey } from './barrier';
import { casemates } from './casemate';
import { hedgehog } from './hedgehog';
import { post } from './post';
import { seawall } from './seawall';

/** The beach's cover: hedgehogs, concrete barriers, boulders; and the trench's gabion rims. */
const cover = (): number[] => {
  const o: number[] = [];
  HEDGEHOGS.forEach((h, s) => hedgehog(o, h, gy, s));
  // Concrete barriers on the beach, gabions on the trench's rims (the user, 2026-12-21: no sandbags).
  ARCS.forEach((a, s) => jersey(o, arcLine(a, arcSteps()), BAG.courses * BAG.course, gy, s));
  PARAPET_RUNS.forEach((r, s) => gabion(o, parapetLine(r), 2 * BAG.course, gy, 300 + s));
  PARADOS_RUNS.forEach((r, s) => gabion(o, parapetLine(r, 1), BAG.course + 0.05, gy, 400 + s));
  BOULDERS.forEach(b => rock(o, gy, b, 3));
  HEADLANDS.forEach(b => rock(o, gy, b, 4));
  return o;
};

/** Palms where nobody goes: on the headlands and behind the rear's wall, the beach's look round the fight. */
const palms = () => {
  const p = planter();
  const spots: [number, number][] = [];
  for (let i = 0; i < 18; i++) {
    const h = (k: number) => hash(i, k, 97);
    spots.push([30 + 120 * h(1), -9 - 10 * h(2)], [30 + 120 * h(3), FRAME.wide + 9 + 10 * h(4)]);
  }
  for (let i = 0; i < 14; i++) {
    const h = (k: number) => hash(i, k, 98);
    spots.push([FRAME.rear + 6 + 16 * h(1), 8 * i + 6 * h(2)]);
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

export function* beachhead(def: WorldDef): Generator<undefined, Decor, undefined> {
  const land = cover();
  yield;
  const works = seawall().concat(casemates(), post());
  yield;
  // The barges' kits, built while the match loads (the 2026-12-19 rule): drawn each frame after.
  warmBarges(def.assault?.barges.length ?? 0);
  yield;
  return {
    land: land.concat(works),
    sky: [],
    layers: drawnLayers(),
    glass: [],
    rock: GRANITE,
    grass: [],
    grassFar: 0,
    instances: palms(),
    instanced: PALM_INSTANCE,
    fade: FERN_BLADE,
    leaves: LEAVES,
    forest: FOREST_GLSL + BARK_PIXEL + FERN_VEINS,
    blazes: [],
    sand: shore(def),
    sea: lagoon(def),
    smoke: [],
    shader: BEACH_SHADER,
    barges: bargeDrawer,
  };
}
