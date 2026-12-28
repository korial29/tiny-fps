// The jails' scenery (shared/cells/, docs/ESCAPE.md), loaded with its own chunk: a blockout, its brushes plain, with
// what the rules need drawn as in the night fort, whose pieces these are (client/fort/): the lamps, the
// searchlights and the grate. Then the lava far below and the volcano's rim, to tell where the way goes.
import type { WorldDef } from '../../shared/world';
import { build } from '../../shared/world';
import { TERRAN } from '../fort/dress/types';
import { createLamps, heads } from '../fort/lamps';
import { boulder } from '../fort/props/rocks';
import { FORT_SHADER } from '../fort/search/glsl';
import { createSearch } from '../fort/search/index';
import { chance, stuffOf } from '../fort/stuff';
import { createWeak } from '../fort/weak/index';
import type { Vec3 } from '../mesh';
import { level, palette } from '../render/level';
import type { Decor } from '../render/scene';
import { lampBox } from '../yard/kit';
import { BEACONS, GLOW, LAMPS, LAVA, RING } from './data';

/** The corners of a box [x0, x1, y0, y1, z0, z1]. */
const ends = (b: readonly number[]): [Vec3, Vec3] => [
  [b[0], b[2], b[4]],
  [b[1], b[3], b[5]],
];

/** The scenery, a part at a time, a yield between two (tasks.ts drive()). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const world = build(def);
  const pal = palette(world);
  const v = level(world);
  yield;
  heads(v, stuffOf(v, pal), LAMPS);
  for (const [b, rgb] of [
    ...BEACONS,
    [LAVA.box, LAVA.rgb] as const,
    [GLOW.box, GLOW.rgb] as const,
  ]) {
    lampBox(v, ...ends(b), rgb);
  }
  for (let i = 0; i < RING.n; i++) {
    const a = (i * 2 * Math.PI) / RING.n;
    const r = RING.r + RING.r2 * chance(i, 1);
    const h = RING.h * (0.6 + chance(i, 2));
    boulder(
      v,
      [r * Math.cos(a), RING.foot, r * Math.sin(a)],
      [RING.w, h - RING.foot, RING.w],
      RING.light,
      2,
    );
  }
  yield;
  const { weak: spots, searchlights } = def.fort!;
  const weak = createWeak(pal, TERRAN, spots, 'cells');
  return {
    land: v,
    sky: [],
    lamps: weak.lit(createLamps(LAMPS)),
    shader: FORT_SHADER,
    search: createSearch(pal, searchlights),
    weak,
  };
}
