// Tranquility's scenery (docs/MOON.md), loaded with its own chunk when a match starts on the moon:
// the crater and its base, the station in orbit and the Earth. Nothing else imports these meshes.
import type { WorldDef } from '../../shared/world';
import type { Crests } from '../emblem/crests';
import type { Decor } from '../render';
import { furnishing } from '../moonbase';
import { GLAZE } from '../moonbase/mirror';
import { sunbeams } from '../moonbase/sunbeams';
import { HEAVENS, heavens, moonscaping } from '.';
import { hangar, satellite } from '../station/satellite';
import { STATION } from '../station/draw';
import { MOON_SHADER } from './shader';
import { drawnLayers } from '../moonbase/drawn';

/**
 * The moon's ground drawn once, its runners' colours by key (render.ts palette), and its Earth
 * apart: a part at a time, a yield between two (tasks.ts drive()).
 */
export default function* (def: WorldDef, crests?: Crests): Generator<undefined, Decor, undefined> {
  // concat(), not push(...): a spread of a million numbers overflows the stack.
  let land = yield* moonscaping(def);
  yield;
  land = land.concat(furnishing(def, crests));
  if (def.station) {
    yield;
    land = land.concat(satellite(def.station), hangar(def.station));
  }
  yield;
  const layers = drawnLayers();
  yield;
  return {
    land,
    layers,
    sky: heavens(),
    heavens: HEAVENS,
    glaze: GLAZE,
    station: STATION,
    beams: sunbeams,
    shader: MOON_SHADER,
  };
}
