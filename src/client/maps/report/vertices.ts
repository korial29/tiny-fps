// A map's scenery vertices by level of detail, as the scenery guard counts them
// (src/client/perf/scenery.test.ts, vertices.data.ts): all of them, then what a view can draw at
// most near the eye and past the switch distances.
import { build } from '../../../shared/world';
import type { WorldDef } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import { decor, sceneryOf } from '../../render/scenery/decor';

export interface Vertices {
  /** Every opaque and layered vertex the scenery lays (vertices.data.ts SCENERY.all). */
  all: number;
  /** Near the eye: all but the detail's stand-ins (render/detail/), drawn past its reach only. */
  near: number;
  /** Past the switch distances: all but the detail's fine pieces and the undergrowth's fine plants. */
  far: number;
}

/** The vertices of the scenery of `def`, by level of detail; its scenery's chunk is loaded first. */
export const vertices = async (def: WorldDef): Promise<Vertices> => {
  const s = sceneryOf(build(def), await decor(def));
  const all = s.v.length / STRIDE;
  const d = s.detail;
  const stand = d ? d.far + d.flatFar : 0;
  const fine = d ? d.near + d.flatNear : 0;
  const plants = (s.layers ?? [])
    .filter(l => l.role === 'grass')
    .reduce((n, l) => n + l.n - (l.tiles?.low ?? 0), 0);
  return { all, near: all - stand, far: all - fine - plants };
};
