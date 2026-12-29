// The water of a map at a place: the sea's one level (WorldDef.water), or a pool's of its own (WorldDef.pools), the
// caves' drowned tunnel. The physics, the page and its sounds ask it here.

/** Water that lies in a box of the plan alone: all under `level` in it is water, and nothing anywhere else on the map. */
export interface PoolDef {
  min: readonly [x: number, z: number];
  max: readonly [x: number, z: number];
  level: number;
  /** How clear it is to an eye in it, 0 to 1: the share of the sea's own blur and tint (render.ts) it is spared. */
  clear: number;
}
interface Wet {
  water?: number;
  pools?: readonly PoolDef[];
}

/** The pool over whose box (x, z) is, if any. */
export const poolAt = (def: Wet, x: number, z: number): PoolDef | undefined => {
  const { pools } = def;
  if (pools) {
    for (const p of pools) {
      if (x >= p.min[0] && x <= p.max[0] && z >= p.min[1] && z <= p.max[1]) {
        return p;
      }
    }
  }
  return undefined;
};

/** The height of the water's surface at (x, z), undefined where there is none. */
export const waterAt = (def: Wet, x: number, z: number): number | undefined =>
  def.water ?? poolAt(def, x, z)?.level;
