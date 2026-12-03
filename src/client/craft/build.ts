import { bay, ducts, pipes, trench } from './build/detail';
import { canopy, cockpit, spine, struts } from './build/canopy';
import { circuits } from './build/circuits';
import { engine } from './build/engine';
import { hull, noseMarks } from './build/hull';
import type { Build } from './build/types';
import { arms, fin, wings } from './build/wing';

/** The body in its own frame at a level of detail: what keeps its colours, and what takes the team's, white. */
export const build = (lod: number): [number[], number[]] => {
  const c: Build = { o: [], t: [], lod };
  hull(c);
  noseMarks(c);
  const frame = canopy(c);
  if (lod > 0) {
    struts(c, frame);
    cockpit(c, frame);
  }
  const end = spine(c, frame.rear);
  if (lod > 1) {
    bay(c);
    for (const s of [-1, 1]) {
      trench(c, s);
      circuits(c, s);
      pipes(c, s, frame.rear, end);
    }
    ducts(c);
  }
  for (const s of [-1, 1]) {
    wings(c, s);
    engine(c, s);
    fin(c, s);
    arms(c, s);
  }
  return [c.o, c.t];
};
