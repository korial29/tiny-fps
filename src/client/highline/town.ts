import { HIGHLINE } from '../../shared/map';
import type { World } from '../../shared/world';
import type { Detail } from '../render/detail/detail';
import { level, palette } from '../render/level';
import { city } from '../city/drawn';
import { bevel } from './bevel';
import { detailed, dress, plain } from './dress';
import { DETAIL_NEAR, DETAIL_TILE } from './lod';
import { encase } from './plant';
import { surface } from './surface';
import { FLAT_CITY } from './surface/flat';

/**
 * The city's brushes as they are drawn: the map's own bevelled (highline/bevel.ts), the skyline's
 * square, as level(); then Highline's detail: the steel under its raised pieces, its facades' bands
 * and its rooftop plant (highline/), its ledges cased as air-conditioning plant. All of it on
 * Highline's own surfaces (highline/surface/). `base` is drawn at every distance; `detail`, handed
 * to the detail module (render/detail/), holds the fine pieces drawn near the eye only and their
 * stand-ins (highline/lod.ts), and the small parts drawn with the simple program (FLAT_PARTS):
 * none on a map without Highline's detail.
 */
export const town = (world: World): { base: number[]; detail: Detail | undefined } => {
  const drawn = city(world);
  const n = world.def.brushes.length;
  // Highline's ledges are drawn cased as air-conditioning plant (highline/plant.ts).
  const cased: World =
    world.def.brushes === HIGHLINE.brushes
      ? { ...drawn, def: { ...drawn.def, brushes: encase(drawn.def.brushes, world.def.floor) } }
      : drawn;
  const d = dress(world, drawn, n, palette(drawn), false);
  const f = dress(world, drawn, n, palette(drawn), true);
  // What the simple program cannot draw (a grate) goes back with the rest.
  const [fb, fn, ff, fx] = [
    plain(f.base, d.base),
    plain(f.near, d.near),
    plain(f.far, d.far),
    plain(f.bare, d.bare),
  ];
  return {
    base: [
      ...surface([...bevel(cased, palette(drawn), n), ...level(drawn, n)], true),
      ...surface(d.base, false),
    ],
    detail: detailed(world.def)
      ? {
          near: surface(d.near, false),
          far: surface(d.far, false),
          bare: surface(d.bare, false),
          flat: {
            base: surface(fb, false),
            near: surface(fn, false),
            far: surface(ff, false),
            bare: surface(fx, false),
          },
          tile: DETAIL_TILE,
          reach: DETAIL_NEAR,
          material: FLAT_CITY,
        }
      : undefined,
  };
};
