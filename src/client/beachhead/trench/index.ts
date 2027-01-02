// The trenches behind the bunkers as they are drawn (the user, 2026-12-22: "a network of connecting trenches
// behind the bunkers, with larger round zones holding military equipment"; docs/ASSAULT.md "The trenches"):
// the turned earth over the banks (spoil.ts), the mud on the floors (mud.ts), the revetments along the floors' outline (revet.ts), the
// duckboards and the fire steps (boards.ts), over the boxes of shared/beachhead/parapet.ts; the rounds'
// equipment (gear/), over those of gear.ts. Drawn in steps by distance (render/detail/steps.ts, 2026-12-23):
// whole in the frame and in the sun's map, they cost a third of the frame more.
import { createSteps, laySteps, type Dressing } from '../../render/detail/steps';
import type { Vec3 } from '../../mesh';
import { overLip } from '../unseen';
import { duckboards, firesteps } from './boards';
import { LEVEL } from './data';
import type { P } from './field';
import { runs } from './outline';
import { loose, solids } from './gear/index';
import { revet } from './revet';
import { prints, puddles } from './mud';
import { clods, spoil } from './spoil';

/** The whole network, the sun in the direction `sun`. */
export const trenches = (sun: Vec3): Dressing => {
  const o = createSteps(LEVEL.tile);
  const edges: [P, P][] = [];
  spoil(o, (a, b) => edges.push([a, b]));
  clods(o);
  puddles(o);
  prints(o);
  revet(o, runs(edges), sun);
  duckboards(o);
  firesteps(o);
  solids(o);
  loose(o);
  return laySteps(o, { ...LEVEL, apart: true }, overLip);
};
