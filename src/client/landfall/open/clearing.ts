// The scenery of an open tactics map on Landfall (WorldDef.open, the user, 2026-12-22), loaded with a
// chunk of its own when a match starts on one: a clearing between the sea and the jungle, a Maya town's
// stone on it, drawn from its plan over its ghost brushes. Its shaders, its palms and its volcano are the
// hand-made map's (../landfall.ts).
import { BANNER_H } from '../../../shared/gen/open/data';
import { SURF } from '../../../shared/gen/open/types';
import { TEAM_TINT } from '../../../shared/map';
import { ZED } from '../../../shared/beach';
import { tints } from '../../../shared/world';
import type { WorldDef } from '../../../shared/world';
import { FOREST_GLSL } from '../../foliage/layers';
import { STRIDE } from '../../mesh';
import { fieldOf } from '../../open/field';
import { pads } from '../../open/pads';
import { BARK_PIXEL, FERN_BLADE, FERN_VEINS, PALM_INSTANCE } from '../../palms/glsl';
import { LEAVES } from '../../palms/leaves';
import type { Decor } from '../../render';
import { lightOf } from '../../shape/textured';
import { volcano } from '../../volcano';
import { drawnLayers } from '../drawn';
import { GRANITE } from '../granite';
import { tint } from '../ruins';
import { BEACH_SHADER } from '../shader';
import { isle } from '../shore';
import { clump, palisade } from './clumps';
import { PADS } from './data';
import { canopy, growth } from './grove';
import { feet } from '../../open/feet';
import { apron, bank, level, past } from './ground';
import type { Pale } from './ground';
import { edges, kerb, ramps, slabs } from './stone';
import { bridges } from './wood';

/** The clearing, a family at a time, a yield between two (tasks.ts drive()). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const open = def.open!;
  const [land, sand, sea]: number[][] = [[], [], []];
  const pale: Pale = def.cove!.sand;
  const stone = tint(pale[0]);
  const planks = lightOf(tints(def), open.tints.paint);
  const f = fieldOf(open);
  yield;
  level(sand, open, f, pale);
  yield;
  past(sand, land, sea, open, f, pale);
  yield;
  // A cenote's outline is kerbed in stone; the map's edge, a bay's and a river's are banks of sand.
  const lines = f.lines.map(line => {
    const xs = line.map(p => p[0]);
    const around = Math.max(...xs) - Math.min(...xs) > f.w / 2;
    const bridged = line.some(([x, z]) => f.share(SURF.BRIDGE, x, z) > 0.02);
    return { round: !around && !bridged, line: feet(f, line) };
  });
  lines.forEach(({ round, line }, i) => {
    if (round) {
      apron(sand, open, f, line, pale);
      kerb(land, open.ground, line, stone);
    } else {
      bank(sand, open, f, line, pale, i);
    }
  });
  yield;
  slabs(land, open, stone);
  edges(land, open, stone);
  ramps(land, open, stone);
  bridges(land, open, planks, stone);
  pads(land, open, PADS);
  yield;
  for (const c of open.clumps) {
    clump(land, c, open.ground + c.h, { stone, planks });
  }
  // The palisades over the banners' boxes (gen/open/camp.ts), known by their teams' tints.
  TEAM_TINT.forEach((rgb, team) => {
    const b = def.brushes.find(
      q => String(q.tint) === String(rgb) && q.sheer && q.max[1] === open.ground + BANNER_H,
    );
    if (b) {
      palisade(land, b.min, b.max, team ? 1 : -1, rgb);
    }
  });
  yield;
  canopy(land, open, f);
  yield;
  const grown = growth(
    open,
    f,
    lines.filter(l => !l.round).map(l => l.line),
  );
  yield;
  // The hand-made map's volcano and its far island, round this one's middle, at this one's sea.
  const [afar, far]: number[][] = [volcano(), []];
  isle(far);
  for (const v of [afar, far]) {
    for (let i = 0; i < v.length; i += STRIDE) {
      v[i + 1] += open.water!;
      v[i + 2] += (f.l - ZED) / 2;
    }
  }
  return {
    land: land.concat(afar),
    sky: [],
    layers: drawnLayers(),
    glass: [],
    rock: GRANITE,
    ...grown,
    instanced: PALM_INSTANCE,
    fade: FERN_BLADE,
    leaves: LEAVES,
    forest: FOREST_GLSL + BARK_PIXEL + FERN_VEINS,
    blazes: [],
    sand: sand.concat(far),
    sea,
    smoke: [],
    shader: BEACH_SHADER,
  };
}
