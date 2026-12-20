// The tactics' definition of a map drawn (lot 3, 2026-12-20): Highline's own with its buildings,
// a generated Highline with them where search.ts finds them room (apply.ts), built once each.
// Pure, no DOM (site.test.ts).
import { MAPS } from '../../../../src/shared/maps';
import type { WorldDef } from '../../../../src/shared/world';
import { tacticsOf } from '../brushes';
import { withSite } from './apply';
import type { Site } from './place';
import { siteOf } from './search';

/** The site of each generated Highline played with its buildings (tacticsFor()). */
const sites = new WeakMap<WorldDef, Site>();
/** Where the buildings stand on `def`, a generated Highline's with them (tacticsFor()); none on Highline's own. */
export const siteIn = (def: WorldDef): Site | undefined => sites.get(def);

const placed = new WeakMap<WorldDef, WorldDef>();
/**
 * The definition the tactics play for `map` drawn as `def`: Highline's own with its buildings
 * (tacticsOf()); a generated Highline with them where search.ts finds them room, built once;
 * else `def`, its points between the bases (points.ts pointsOf()).
 */
export const tacticsFor = (map: string, def: WorldDef): WorldDef => {
  if (def === MAPS.highline) {
    return tacticsOf(def);
  }
  if (map !== 'highline' || def.of) {
    return def;
  }
  let out = placed.get(def);
  if (!out) {
    const site = siteOf(def);
    out = site ? withSite(def, site) : def;
    if (site) {
      sites.set(out, site);
    }
    placed.set(def, out);
  }
  return out;
};
