// The landing's scenery (docs/ASSAULT.md, the user, 2026-12-19), drawn by Landfall's chunk when its
// map has WorldDef.assault (landfall/landfall.ts): Landfall's sand and sea from the relief (shore.ts),
// its granite, palms and palette; the landing's own cover, seawall, casemates, trench and command
// post, every piece round or bevelled (the user: no cubes or boxes on this map).
import { hash } from '../../shared/maths/hash';
import { ARCS, BAG, BOULDERS, HEDGEHOGS, arcLine, arcSteps } from '../../shared/beachhead/cover';
import { FRAME } from '../../shared/beachhead/frame';
import { gy } from '../../shared/beachhead/ground';
import { HEADLANDS, PARADOS_RUNS, PARAPET_RUNS, parapetLine } from '../../shared/beachhead/works';
import { GROVE } from '../../shared/beachhead/level';
import { TREES } from '../../shared/beachhead/flora';
import type { WorldDef } from '../../shared/world';
import { FOREST_GLSL } from '../foliage/layers';
import { rock } from '../jungle/rocks';
import { fern, frond } from '../jungle/models';
import { FERN_STAND, MARRAM_TUFT } from './data';
import { mound } from '../jungle/mound';
import { flowers } from '../foliage/flower';
import { tiled } from '../render/detail/tiles';
import { GRASS_TILE } from '../landfall/constants';
import { STRIDE } from '../mesh';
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
import { clumpMass } from './clump';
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

/** Palms where nobody goes: on the headlands and behind the rear's wall, the beach's look round the fight; and the hill's. */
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
  // The palms of the dune's clumps (shared/beachhead/flora.ts), standing in their mass, leaning a little.
  for (const [x, z, size, s] of GROVE.palms) {
    const lean = 0.5 + 1.6 * hash(s, 1, 133);
    const down = x < FRAME.crest ? -1 : 1;
    p.add(
      x,
      gy(x, z),
      z,
      TREES.r[0] + (TREES.r[1] - TREES.r[0]) * hash(s, 4, 133),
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
 * The dune's ferns (shared/beachhead/flora.ts), in clumps and round the palms' clumps: ferns and
 * banana plants, a clump of flowers by one in four, drawn as Landfall's undergrowth is: in tiles near
 * the eye (Decor.grass), their far shapes and blocks first to GRASS_FAR (Decor.grassFar), and before
 * those their blocks alone to DUNE_FAR (Decor.grassDistant), the dune as the barges see it.
 */
const undergrowth = () => {
  const [brush, low, stand]: number[][] = [[], [], []];
  for (const [x, z, big, s] of GROVE.ferns) {
    const y = gy(x, z);
    // Seen from the beach, the way down the hill.
    mound(low, x, y, z, s, [-1, 0], big ? 1.25 : 1);
    // From the barges and the plateau alike past GRASS_FAR: every side, no leaf to flicker.
    mound(stand, x, y, z, s, [0, 0], (big ? 1.25 : 1) * FERN_STAND.wide, true);
    fern(brush, x, y, z, s, big, big ? 6 : 7, big ? 8 : 4, low);
    if (hash(s, 5, 139) < 0.25) {
      flowers(brush, x + 0.5, gy(x + 0.5, z), z + 0.4, s + 1, low);
    }
  }
  // The marram dotted over the sand: a few long blades from one root, with the far shapes (to GRASS_FAR).
  const t = MARRAM_TUFT;
  for (const [x, z, s] of GROVE.marram) {
    const y = gy(x, z) - 0.05;
    for (let i = 0; i < t.blades; i++) {
      const h = (k: number) => hash(s, i * 4 + k, 175);
      const k = 0.85 + 0.3 * h(3);
      frond(
        low,
        [x + 0.15 * (h(0) - 0.5), y, z + 0.15 * (h(1) - 0.5)],
        (2 * Math.PI * (i + h(2))) / t.blades,
        t.rise[0] + t.rise[1] * (h(0) - 0.5),
        t.long[0] + t.long[1] * h(1),
        t.wide,
        t.steps,
        t.rgb.map(v => v * k),
      );
    }
  }
  const [far, distant] = [tiled(low, GRASS_TILE), tiled(stand, GRASS_TILE)];
  return {
    grass: distant.concat(far, tiled(brush, GRASS_TILE)),
    grassFar: far.length / STRIDE,
    grassDistant: distant.length / STRIDE,
  };
};

export function* beachhead(def: WorldDef): Generator<undefined, Decor, undefined> {
  const land = cover();
  yield;
  const works = seawall().concat(casemates(), post());
  // The palms' clumps' masses, drawn at every distance (clump.ts).
  GROVE.clumps.forEach(c => clumpMass(works, c, gy));
  yield;
  // The barges' kits, built while the match loads (the 2026-12-19 rule): drawn each frame after.
  warmBarges(def.assault?.barges.length ?? 0);
  yield;
  const { grass, grassFar, grassDistant } = undergrowth();
  yield;
  return {
    land: land.concat(works),
    sky: [],
    layers: drawnLayers(),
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
    sand: shore(def),
    sea: lagoon(def),
    smoke: [],
    shader: BEACH_SHADER,
    barges: bargeDrawer,
  };
}
