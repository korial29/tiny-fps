// The tactics' definition of a map drawn (lot 3, 2026-12-20): Highline's own with its buildings,
// a generated Highline with them where search.ts finds them room (apply.ts), built once each; since
// lot 4 (2026-12-20) Tranquility's own and its generated variants too, on slabs (relief.ts), and
// since lot 5 (2026-12-20) Landfall's generated variants, on plinths on dry sand.
// Pure, no DOM (site.test.ts).
import { MAPS } from '../../../maps';
import { MOON_SURVIVAL } from '../../../moon';
import type { WorldDef } from '../../../world';
import { tacticsOf } from '../brushes';
import { withSite } from './apply';
import type { Site } from './place';
import { siteOf } from './search';
import { bareOf, keepOf } from './seraph';

/** The maps whose drawings carry the buildings where search.ts finds them room: their own and their generated variants'. */
export const SITED = new Set(['highline', 'tranquility', 'seraphfall', 'landfall']);

/** The site of each map played with its buildings (tacticsFor()). */
const sites = new WeakMap<WorldDef, Site>();
/** Where the buildings stand on `def`, a generated Highline's with them (tacticsFor()); none on Highline's own. */
export const siteIn = (def: WorldDef): Site | undefined => sites.get(def);

const placed = new WeakMap<WorldDef, WorldDef>();
/**
 * The definition the tactics play for `map` drawn as `def`: Highline's own with its buildings
 * (tacticsOf()); a generated Highline, Tranquility's own or a generated Tranquility with them
 * where search.ts finds them room, built once; else `def`, its points between the bases (points.ts
 * pointsOf()). Tranquility's own is played as in survival (lot 4, 2026-12-20, the main session:
 * no combat ships and no orbital station, as its generated variants have none; a bot sent to the
 * station's errand left his squad's orders), its buildings on that. Landfall's own, the Hunter's
 * capital, plays the assault and never the offensive (lot 5, 2026-12-20, the main session:
 * conquest/enemy.ts offensiveOn()): it keeps `def`, its points between the bases.
 */
export const tacticsFor = (map: string, def: WorldDef): WorldDef => {
  if (def === MAPS.highline) {
    return tacticsOf(def);
  }
  // An open map (gen/open/, the user, 2026-12-22) brings its buildings' places in its plan.
  if (def.open && !def.of) {
    let open = placed.get(def);
    if (!open) {
      // Its motor pools' spots are the vehicles' (tactics/vehicles/): a slot each, red's first.
      const [red, blue] = def.open.pools;
      open = {
        ...withSite(def, def.open.site),
        rovers: [...red.cars, ...blue.cars],
        ships: [...red.planes, ...blue.planes],
      };
      sites.set(open, def.open.site);
      placed.set(def, open);
    }
    return open;
  }
  if (!SITED.has(map) || def.of || def === MAPS.landfall) {
    return def;
  }
  let out = placed.get(def);
  if (!out) {
    const base = def === MAPS.tranquility ? MOON_SURVIVAL : def;
    const site = siteOf(base, keepOf(map), bareOf(map));
    out = site ? withSite(base, site) : base;
    if (site) {
      sites.set(out, site);
    }
    placed.set(def, out);
  }
  return out;
};
