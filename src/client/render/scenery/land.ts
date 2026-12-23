import type { World } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import { vision, zones } from '../vision';
import { level } from '../level';
import type { Layer, Scenery } from './types';

/** A layer's vertices (Layer), before they are counted. */
export type Laid = Omit<Layer, 'n'> & { v: number[] };

/**
 * The vertices of a map with scenery of its own, drawn once: its brushes, then `mid` (what its
 * Decor and its own code draw), the runner's red and the team zones, its `dressing` if it has some
 * (Decor.dressing), the last of the opaque ones, then its layers in order,
 * the ground's last vertices.
 */
export const landOf = (
  world: World,
  mid: number[][],
  layers: Laid[] = [],
  dressing: number[] = [],
): Scenery => ({
  v: ([] as number[]).concat(
    level(world),
    ...mid,
    vision(world.def),
    zones(world.def),
    dressing,
    ...layers.map(l => l.v),
  ),
  dressed: dressing.length / STRIDE,
  layers: layers.map(({ v, ...l }) => ({ ...l, n: v.length / STRIDE })),
});
