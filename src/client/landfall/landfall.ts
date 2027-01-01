// Landfall's scenery (docs/BEACH.md), loaded with its own chunk when a match starts on the beach:
// the forest, the headlands' rocks and their granite, the volcano behind, the crashed ship, the lagoon's seabed and the bunker. Nothing else imports
// these meshes. Its buggies' look comes with it too.
import type { WorldDef } from '../../shared/world';
import type { Decor } from '../render';
import type { Crests } from '../emblem/crests';
import { BUGGY } from '../buggy';
import { bunker } from '../bunker';
import { GRANITE } from './granite';
import { canopy } from '../hulk/cabin';
import { hulk } from '../hulk/parts';
import { blazes } from '../burnt/fire';
import { hearths } from '../hulk/camp';
import { FOREST_GLSL } from '../foliage/layers';
import { tiled } from '../render/detail/tiles';
import { GRASS_TILE } from './constants';
import { STRIDE } from '../mesh';
import { parts } from '../jungle';
import { seabed } from '../seabed';
import { BARK_PIXEL, FERN_BLADE, FERN_VEINS, PALM_INSTANCE } from '../palms/glsl';
import { LEAVES } from '../palms/leaves';
import { volcano } from '../volcano';
import { lagoon, shore } from './shore';
import { plumes } from './smoke';
import { STATION } from '../station/draw';
import { BEACH_SHADER } from './shader';
import { crest } from './crest';
import { ruins } from './ruins';
import { drawnLayers } from './drawn';
import { beachhead } from '../beachhead';
import type * as Den from '../den';
import type * as Storm from '../weather/downpour';

/**
 * The beach's forest, then its wreck: a yield between the two (tasks.ts drive()); with the factions'
 * `crests` at its camps (crest.ts), or on the landing's bunkers (beachhead/banners.ts); `den`, the Jarl's
 * (WorldDef.den, docs/JARL.md), a chunk of its own that his fight alone loads;
 * `storm`, the landing's (weather/), another.
 */
export default function* (
  def: WorldDef,
  crests: Crests = [[], []],
  den?: typeof Den,
  storm?: typeof Storm,
): Generator<undefined, Decor, undefined> {
  // The landing's map (WorldDef.assault, docs/ASSAULT.md): its own pieces on Landfall's sand and sea.
  if (def.assault) {
    return yield* beachhead(def, crests, storm);
  }
  // The undergrowth apart (Decor.grass): drawn near the eye only, in no shadow map; the palms by instance (Decor.instances).
  const { brush, low, trees, ...rest } = parts(def);
  const land = ([] as number[]).concat(...Object.values(rest));
  // The plants' far shapes first, then their fine ones (Decor.grassFar).
  const far = tiled(low, GRASS_TILE);
  const grass = far.concat(tiled(brush, GRASS_TILE));
  yield;
  // A generated beach (WorldDef.cove) has no wreck, so no cockpit's glass and no fires in the
  // trees it burnt, and no volcano behind: its camps' hearths only.
  const cove = !!def.cove;
  const fires = [...(cove ? [] : blazes(def)), ...hearths(def), ...(den?.flames() ?? [])];
  yield;
  // The metal's and the wood's drawn strokes (drawn.ts, 2026-12-19), on the beach's own layers.
  const layers = drawnLayers();
  // concat(), not push(...): a spread of a million numbers overflows the stack.
  return {
    // A forest seed's ruins (ruins.ts) in the land's program: large faces of granite.
    land: land.concat(
      hulk(def),
      cove ? [] : volcano(),
      seabed(def),
      bunker(def),
      ruins(def.cove),
      crest(def, crests, trees),
      den?.den() ?? [],
    ),
    sky: [],
    layers,
    glass: cove ? [] : canopy(),
    rock: GRANITE,
    car: BUGGY,
    grass,
    grassFar: far.length / STRIDE,
    instances: trees,
    instanced: PALM_INSTANCE,
    fade: FERN_BLADE,
    leaves: LEAVES,
    forest: FOREST_GLSL + BARK_PIXEL + FERN_VEINS,
    blazes: fires,
    sand: shore(def),
    sea: lagoon(def),
    smoke: plumes(def, fires),
    station: STATION,
    shader: BEACH_SHADER,
    ...(den && { storm: den.createRaid, lasers: den.lasers }),
  };
}
