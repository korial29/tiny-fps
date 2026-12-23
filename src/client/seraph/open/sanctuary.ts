// The scenery of an open tactics map on Seraphfall (WorldDef.open, the user, 2026-12-22), loaded
// with a chunk of its own when a match starts on one: the fallen angel's sanctuary, its floor
// whole over a lake of lava, drawn from its plan over its ghost brushes. Seraphfall's materials, sky and
// motes are the other maps' (../seraphfall.ts).
import type { WorldDef } from '../../../shared/world';
import { GROUND } from '../../../shared/gen/open/seraph/data';
import { BANNER_H } from '../../../shared/gen/open/data';
import { TEAM_TINT } from '../../../shared/map';
import type { Decor } from '../../render';
import { tinted } from '../remains';
import { look } from '../look';
import { around } from './around';
import { clump, screen } from './clumps';
import { edges, ramps } from './edges';
import { floors, marks } from './floor';

/** The sanctuary, a family at a time, a yield between two (tasks.ts drive()). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const open = def.open!;
  const land: number[] = [];
  floors(land, open);
  marks(land, open);
  yield;
  edges(land, open);
  ramps(land, open);
  yield;
  for (const c of open.clumps) {
    clump(land, c, open.ground + c.h);
  }
  // The screens over the banners' boxes (gen/open/camp.ts), known by their teams' tints.
  TEAM_TINT.forEach((tint, team) => {
    const b = def.brushes.find(
      q => String(q.tint) === String(tint) && q.sheer && q.max[1] === GROUND + BANNER_H,
    );
    if (b) {
      screen(land, b.min, b.max, team ? 1 : -1, tint);
    }
  });
  yield;
  const [w, l] = [0, 1].map(k => Math.max(...open.floors.map(f => f.q[2 + k])));
  around(land, w, l);
  yield;
  if (open.hues) {
    tinted(land, open.hues);
  }
  yield;
  return { land, ...look() };
}
