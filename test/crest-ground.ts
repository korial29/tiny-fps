// The ground under a point of a map's relief, for the crests' tests.
import { ground, raise } from '../src/shared/relief';
import type { World, WorldDef } from '../src/shared/world';

export const groundOf = (def: WorldDef) => {
  const w = { relief: raise(def.relief!) } as World;
  return (x: number, z: number) => ground(w, x, z);
};
/** The lowest and highest of every k-th number of a mesh's vertices, from the first of them given. */
