// The moon's own legs a building placed on it keeps off (relief.ts slabOf()): the hand-made map's
// jumps, which its definition does not list. Pure, no DOM.
import { CROSSINGS } from '../../../../src/shared/nav/crossings';
import { MOON, MOON_SURVIVAL, hops } from '../../../../src/shared/moon';
import { leap, mirror } from '../../../../src/shared/routes/legs';
import type { Leg } from '../../../../src/shared/routes/legs';
import { ownOf } from '../../../../src/shared/world';
import type { WorldDef } from '../../../../src/shared/world';

type Vec3 = [number, number, number];

/**
 * The hand-made moon's jumps, which its definition does not list (nav/build.ts links them by its
 * identity): the rille's crossings and the hops between the rift's islands, both sides, each from
 * its run-up. A generated moon lists its own (WorldDef.routes, jumps).
 */
export const moonJumps = (def: WorldDef): { from: Vec3; legs: Leg[] }[] => {
  const own = ownOf(def);
  if (own !== MOON && own !== MOON_SURVIVAL) {
    return [];
  }
  const out: { from: Vec3; legs: Leg[] }[] = [];
  for (const [, [x, y, z], legs] of CROSSINGS) {
    out.push(
      { from: [x, y, z], legs },
      { from: [x, y, 280 - z], legs: legs.map(l => mirror(l, 280)) },
    );
  }
  for (const { from, to, sprint } of hops()) {
    for (const [a, b] of [
      [from, to],
      [to, from],
    ]) {
      for (const side of [1, -1]) {
        const [ax, az, bx, bz] = [a[0], 140 + side * a[1], b[0], 140 + side * b[1]];
        const l = Math.hypot(bx - ax, bz - az);
        const [sx, sz] = [ax - (6 * (bx - ax)) / l, az - (6 * (bz - az)) / l];
        out.push({ from: [sx, 0, sz], legs: [leap([ax, az], [bx, bz], 0, { sprint })] });
      }
    }
  }
  return out;
};
