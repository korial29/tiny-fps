// A map's animals alive: made once, stepped each frame, no GL and no DOM (the tests run it as it is).
import type { World } from '../../../shared/world';
import type { Habitat } from '../data';
import { perchesOf } from '../perches';
import type { Fauna, FaunaBudget } from '../types';
import { createButterflies } from './butterflies';
import { createCrabs } from './crabs';
import { createFear } from './fear';
import { createGulls } from './gulls';

/** The share of a noise's reach at which a crab, low on the sand, minds it. */
const LOW = 0.4;

/** `level`, its first `n` vertices the map's opaque ones: what the gulls stand on; without, the solids. */
export const createLife = (
  w: World,
  h: Habitat,
  b: FaunaBudget,
  level?: Float32Array,
  n?: number,
) => {
  const fear = createFear();
  const perches = perchesOf(w, h, level, n);
  const gulls = createGulls(w, h, perches, b.flying, b.standing, fear);
  const crabs = createCrabs(w, h, b.crabs, fear);
  const butterflies = createButterflies(w, h, b.butterflies, fear);
  let now = 0;
  const lists = { gull: gulls.list, crab: crabs.list, butterfly: butterflies.list };
  const fauna: Fauna = {
    near: fear.near,
    nobody: fear.nobody,
    stir: (x, y, z, r) => {
      [fear.x, fear.z] = [x, z];
      gulls.stir(x, y, z, r);
      crabs.stir(x, y, z, r * LOW);
    },
    at: (kind, i) => {
      const a = lists[kind][i];
      return [a.x, a.y, a.z];
    },
  };
  return {
    fauna,
    perches,
    gulls: gulls.list,
    crabs: crabs.list,
    butterflies: butterflies.list,
    step: (dt: number) => {
      now += dt;
      gulls.step(dt, now);
      crabs.step(dt, now);
      butterflies.step(dt);
    },
  };
};
export type Life = ReturnType<typeof createLife>;
