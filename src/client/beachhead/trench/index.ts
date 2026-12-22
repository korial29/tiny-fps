// The trenches behind the bunkers as they are drawn (the user, 2026-12-22: "a network of connecting trenches
// behind the bunkers, with larger round zones holding military equipment"; docs/ASSAULT.md "The trenches"):
// the turned earth over the banks (spoil.ts), the revetments along the floors' outline (revet.ts), the
// duckboards and the fire steps (boards.ts), over the boxes of shared/beachhead/parapet.ts.
import { duckboards, firesteps } from './boards';
import type { P } from './field';
import { runs } from './outline';
import { revet } from './revet';
import { clods, spoil } from './spoil';

/** The whole network. */
export const trenches = (): number[] => {
  const o: number[] = [];
  const edges: [P, P][] = [];
  spoil(o, (a, b) => edges.push([a, b]));
  clods(o);
  revet(o, runs(edges));
  duckboards(o);
  firesteps(o);
  return o;
};
