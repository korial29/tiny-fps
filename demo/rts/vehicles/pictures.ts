// The vehicles' pictures for the consoles and the requisition (the user, 2026-12-23: beside the
// classes' build icons): each drawn once from the game's own model, in our side's colour, the jeep
// in the map's own look, at the classes' tiles' size (cast-art.ts). No picture file. Its models
// come with their chunks, loaded once the page is up.
import { NO_CRESTS } from '../../../src/client/emblem/crests';
import { teamRgb } from '../../../src/client/flag/flag';
import { decor } from '../../../src/client/render/scenery/decor';
import { ROVER } from '../../../src/shared/rover/constants';
import { PLANE } from '../../../src/shared/tactics/vehicles/data';
import { NOBODY } from '../../../src/shared/types';
import type { Rover } from '../../../src/shared/types';
import { build } from '../../../src/shared/world';
import type { WorldDef } from '../../../src/shared/world';
import { raster } from './raster';

const SIZE = 64;

/** A kind's picture as a data URL, undefined until its model is in. */
export type CarArt = (kind: number) => string | undefined;

export const createCarPictures = (
  def: WorldDef,
  team: () => number,
): { of: CarArt; ready: Promise<void> } => {
  let draw: ((kind: number, side: number) => string | undefined) | undefined;
  const drawn = new Map<string, string | undefined>();
  const ready = Promise.all([
    // As the game asks for it (tactics shows no crests): one build of the scenery, not two.
    decor(def, NO_CRESTS),
    import('../../../src/client/rover/draw'),
    import('../../../src/client/craft/assembly'),
  ])
    .then(([d, { rover }, { craft }]) => {
      // A flat floor under the jeep, so that its wheels stand on their springs.
      const floor = build({
        ...def,
        brushes: [{ min: [-20, -5, -20], max: [20, 0, 20], top: 0, side: 0 }],
      });
      const still: Rover = {
        x: 0,
        y: ROVER.WR + ROVER.L0 - 0.08,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: 0,
        pitch: 0,
        roll: 0,
        wy: 0,
        wp: 0,
        wr: 0,
        steer: 0.35,
        driver: NOBODY,
        rider: NOBODY,
      };
      draw = (kind, side) => {
        const out: number[] = [];
        if (kind === PLANE) {
          // In flight: a pilot and speed, its legs folded.
          craft(out, { ...still, ship: true, driver: 0, vz: -20, nades: 4 }, teamRgb(side), 0.5);
        } else {
          rover(out, still, floor, 0, teamRgb(side), 2, 0, d.car);
        }
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [SIZE, SIZE];
        const g = canvas.getContext('2d');
        if (!g) {
          return undefined;
        }
        const img = g.createImageData(SIZE, SIZE);
        img.data.set(raster(out, SIZE));
        g.putImageData(img, 0, 0);
        return canvas.toDataURL();
      };
    })
    // The icons stay (icons.ts).
    .catch(() => {});
  return {
    ready,
    of: kind => {
      const key = `${team()}:${kind}`;
      if (draw && !drawn.has(key)) {
        drawn.set(key, draw(kind, team()));
      }
      return drawn.get(key);
    },
  };
};
