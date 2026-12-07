// The city's scenery as the renderer reads it (maps/sceneries.ts): Highline's and the test
// course's, whose chunk brings Highline's look (Decor.city).
import { vision, zones } from '../render/vision';
import { townOf } from '../render/scene';
import type { MapScenery, ShaderDef } from '../render/scenery/types';
import { trees } from './skyline';
import { street } from './street';

/** A map drawn as the city (render/scene.ts town()): Highline and the test course, whose shader reads Highline's surfaces (CITY). */
const townly = (def: Pick<ShaderDef, 'scenery'>) =>
  def.scenery === undefined || def.scenery === 'city';

export const CITY_SCENERY: MapScenery = {
  of: townly,
  load: () => import('../highline/highline').then(m => m.default()),
  /**
   * The city (townOf()), the street under the brushes, the parks' trees, the runner's red and the
   * team zones; last Highline's small detail, laid out by the detail module, which draws it by distance.
   */
  scenery: (world, d) => {
    const t = townOf(world, d);
    const v = [
      ...t.base,
      ...street(world.def),
      ...trees(world.def),
      ...vision(world.def),
      ...zones(world.def),
    ];
    if (!t.detail) {
      return { v };
    }
    const laid = d.city!.lay(t.detail);
    return { v: v.concat(laid.v), detail: laid.at };
  },
  shader: {
    late: (def, land) => (townly(def) && land ? '#define CITY\n' : ''),
  },
};
