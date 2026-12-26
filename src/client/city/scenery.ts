// The city's scenery as the renderer reads it (maps/sceneries.ts): Highline's and the test
// course's, whose chunk brings Highline's look (Decor.city).
import { vision, zones } from '../render/vision';
import { townOf } from '../render/scene';
import type { MapScenery, ShaderDef } from '../render/scenery/types';

/** A map drawn as the city (render/scene.ts town()): Highline and the test course, whose shader reads Highline's surfaces (CITY). */
export const townly = (def: Pick<ShaderDef, 'scenery'>) =>
  def.scenery === undefined || def.scenery === 'city';

export const CITY_SCENERY: MapScenery = {
  of: townly,
  crests: true,
  load: (def, crests) =>
    Promise.all([
      import('../highline/highline'),
      // The Dreadnought's yard (WorldDef.yard): in its fight alone.
      def.yard ? import('../yard') : undefined,
    ]).then(([m, yard]) => m.default(def, crests, yard)),
  /**
   * The city (townOf()), the street under the brushes and the parks' trees (Highline's chunk's,
   * Decor.city), the runner's red, the team zones and the factions' crests; last Highline's small detail, laid out by the detail module, which draws it by distance.
   */
  scenery: (world, d) => {
    const t = townOf(world, d);
    const v = [
      ...t.base,
      ...(d.city?.street(world.def) ?? []),
      ...(d.city?.trees(world.def) ?? []),
      // No runner's red on an open tactics map: nothing there is climbed (the user, 2026-12-22).
      ...(world.def.open ? [] : vision(world.def)),
      ...zones(world.def),
      ...(d.city?.crests ?? []),
    ];
    if (!t.detail) {
      return { v };
    }
    const laid = d.city!.lay(t.detail);
    return { v: v.concat(laid.v), detail: laid.at };
  },
};
