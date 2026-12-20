// A generated Highline with the buildings where search.ts puts them (lot 3, 2026-12-20): their
// boxes as ghost brushes, B's mat as the map's own brush, the props they take the place of gone
// with their twins, the pick-ups and racks by them moved. A definition of its own (`of` the
// variant); the variant itself is left as it is. Pure, no DOM (site.test.ts).
import { pad } from '../../../../src/shared/highline/brushes';
import { box } from '../../../../src/shared/moon/boxes';
import { CONCRETE, METAL, STEEL } from '../../../../src/shared/moon/constants';
import { ORANGE } from '../../../../src/shared/highline/constants';
import type { Brush, TeamDef, WorldDef } from '../../../../src/shared/world';
import { boxesOf, ghostOf } from '../brushes';
import { MAT_PAD } from './data';
import { RACKS } from './ground';
import { boxAt } from './place';
import type { Site } from './place';

type Vec3 = [number, number, number];

/** The three where `site` puts them: their boxes as ghost brushes, and B's mat (its first form's) as the map's own. */
export const siteBrushes = (site: Site): Brush[] => {
  const b = site.placed[1];
  const built = (i: number) => !site.bare?.includes(i);
  const mat = b.form === 0 && built(1) ? [boxAt(1, b, MAT_PAD)] : [];
  // On a relief, each on its slab: A and C a concrete plinth, B a deck as the generated moon's
  // bridges (gen/moon/index.ts), metal over steel.
  const slabs = (site.slabs ?? []).map(([lo, hi], i) =>
    box(
      lo[0],
      lo[1],
      lo[2],
      hi[0],
      hi[1],
      hi[2],
      i === 1 ? METAL : CONCRETE,
      i === 1 ? STEEL : CONCRETE,
    ),
  );
  return [
    ...site.placed.flatMap((p, i) =>
      built(i) ? boxesOf(i, p.form).map(b => ghostOf(boxAt(i, p, b))) : [],
    ),
    ...mat.map(([lo, hi]) => pad(lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], ORANGE)),
    ...slabs,
  ];
};

/** `def` with the buildings where `site` puts them, its props cleared, its pick-ups and racks moved. */
export const withSite = (def: WorldDef, site: Site): WorldDef => {
  const to = (p: Vec3) => site.moves.find(([from]) => from === p)?.[1] ?? p;
  const moved = (l: Vec3[] | undefined) => l?.map(to);
  const team = (t: TeamDef): TeamDef => ({
    ...t,
    ...Object.fromEntries(RACKS.flatMap(k => (t[k] ? [[k, to(t[k])]] : []))),
  });
  return {
    ...def,
    of: def,
    brushes: [...def.brushes.filter((_, k) => !site.cleared.includes(k)), ...siteBrushes(site)],
    packs: moved(def.packs),
    ammo: moved(def.ammo),
    cells: moved(def.cells),
    vests: moved(def.vests),
    teams: [team(def.teams[0]), team(def.teams[1])],
  };
};
