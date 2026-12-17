// The targets the map report holds every map in MAPS to unless a --targets file says otherwise:
// the rules the map tests already enforce (docs/PLAN.md#level-design-rules-every-map), as
// {name: [target, tolerance]}; a `*` stands for one part of a name (route.*.*.fail).
import type { Targets } from '../../pose/report/proportions';

/** Every map in MAPS: mirrored across the line between its flags, all six racks, sound pick-ups, every route leg flown. */
export const EVERY: Targets = {
  'sym.brushes': [0, 0.001],
  'sym.bases': [0, 0.001],
  'sym.spawns': [0, 0.001],
  'sym.racks': [0, 0.001],
  'sym.pickups': [0, 0.001],
  'racks.missing': [0, 0],
  'pickups.problems': [0, 0],
  'route.*.*.fail': [-1, 0],
};

/**
 * A map's own, over EVERY: HIGHLINE keeps its brushes apart and leaves no crack (highline.test.ts).
 * Tranquility and Landfall held their counts (no ghost brush in the overlaps, nor in the cracks
 * but against a drawn one; `cracks.ghost` counts ghost against ghost), 2026-12-17; a level-design
 * pass brought them to 0 the same day (the user: "traite tes 2 points"), and they stay there.
 */
export const OWN: Record<string, Targets> = {
  highline: { 'overlap.count': [0, 0], 'crack.count': [0, 0] },
  tranquility: { 'overlap.count': [0, 0], 'crack.count': [0, 0], 'cracks.ghost': [0, 0] },
  landfall: { 'overlap.count': [0, 0], 'crack.count': [0, 0], 'cracks.ghost': [0, 0] },
};

/** The units of the measures, by the first part of their name (metres where none is given). */
export const UNITS: Record<string, string> = {
  'sym.unmatched': '',
  'overlap.count': '',
  'crack.count': '',
  'cracks.ghost': '',
  'racks.missing': '',
  'pickups.problems': '',
  fail: 'leg',
  seconds: 's',
  verts: 'verts',
};
