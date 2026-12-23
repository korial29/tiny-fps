// The scenery of an open tactics map on Tranquility (WorldDef.open, the user, 2026-12-22), loaded with a
// chunk of its own when a match starts on one: a mining site levelled on a rise in the great crater,
// drawn from its plan over its ghost brushes. Its shaders (but for the regolith up close, shader.ts), its stars and its Earth are the hand-made
// map's (../tranquility.ts).
import { BANNER_H } from '../../../shared/gen/open/data';
import { GROUND } from '../../../shared/gen/open/moon/data';
import { TEAM_TINT } from '../../../shared/map';
import type { WorldDef } from '../../../shared/world';
import { tints } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Decor } from '../../render';
import { lightOf } from '../../shape/textured';
import { HEAVENS } from '../constants';
import { heavens } from '../sky';
import { around } from './around';
import { clump, screen } from './clumps';
import { edges, ramps } from './edges';
import { feet } from '../../open/feet';
import { fieldOf } from '../../open/field';
import { banks, beyondEdge, level, regolith, stones } from './ground';
import { marks, plates } from './plates';
import { OUTPOST_SHADER } from './shader';

/** The site, a family at a time, a yield between two (tasks.ts drive()). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const open = def.open!;
  const land: number[] = [];
  const pal = tints(def);
  const light = (tint?: Vec3) => lightOf(pal, tint);
  const put = regolith(light(open.tints.wall) - 1);
  const f = fieldOf(open);
  yield;
  level(land, open, f, put);
  yield;
  const lines = f.lines.map(l => feet(f, l));
  banks(land, open, f, lines, put);
  stones(land, open, lines);
  yield;
  beyondEdge(land, open, f, put);
  yield;
  plates(land, open, light);
  marks(land, open);
  edges(land, open, light);
  ramps(land, open, light);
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
  around(land, f, def.sun.dir);
  yield;
  return { land, sky: heavens(), heavens: HEAVENS, shader: OUTPOST_SHADER };
}
