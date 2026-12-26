// Kazehime's nave (docs/KAZEHIME.md, "The nave"; the user, 2026-12-25), a chunk of its own that Seraphfall's scenery loads
// on the map with WorldDef.altar: the sanctuary's nave across the seraph's back, kept by the Hyoko. Everything is
// static, built once with the map, in Seraphfall's materials; its places are shared/altar/data.ts's.
import { ROLE } from '../../shared/kit';
import { banner } from '../emblem/banner';
import type { Vec3 } from '../mesh';
import { BLOCKY, cast, IRONY } from '../seraph/matter';
import { BANNERS, CLOTH, CLOTH_LAMP, GATES, LANTERNS } from './data';
import { floor } from './floor';
import { gate, lantern } from './kit';
import { ruins } from './ruins';
import { around } from './sky';

export { createBattle } from '../boss/kaze/battle';

/** The nave, a family at a time (a yield between two: tasks.ts drive()). */
export function* nave(): Generator<undefined, number[], undefined> {
  const [stone, plain, iron]: number[][] = [[], [], []];
  floor(stone);
  yield;
  const from = stone.length;
  ruins(stone, plain);
  // The masonry's blocks come without a material.
  cast(stone, from, BLOCKY);
  yield;
  yield* around(stone, plain, iron);
  const across: Vec3 = [0, 0, 1];
  GATES.forEach(([at, span, high], i) => gate(plain, at, across, span, high, i + 1));
  for (const [x, y, z, s] of LANTERNS) {
    lantern(stone, plain, [x, y, z], s);
  }
  for (const [top, yaw, width, height] of BANNERS) {
    banner(plain, {
      role: ROLE.NINJA,
      cloth: CLOTH,
      top,
      yaw,
      width,
      height,
      reach: 0.5,
      lamp: CLOTH_LAMP,
    });
  }
  cast(iron, 0, IRONY);
  return stone.concat(plain, iron);
}
