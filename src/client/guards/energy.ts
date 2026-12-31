// The caves' pass over the finished scene (Decor.lasers): what the special attacks of the guards' chief leave, the blades of the halberds,
// and the light of the third weapon in their plain (caves/dead/).
import type { World } from '../../shared/world';
import type { LaserPass } from '../render/scene';
import type { Targets } from '../render/types';
import { createShaft } from '../caves/dead/shaft';
import { createLasers } from './laser/pass';
import { createSpecials } from './specials/pass';

export const createEnergy = (
  gl: WebGL2RenderingContext,
  world: World,
  target: Pick<Targets, 'layers' | 'art'>,
): LaserPass => {
  const all = [createShaft, createSpecials, createLasers].map(make => make(gl, world, target));
  return {
    setup: () => all.forEach(p => p.setup()),
    draw: (...frame) => all.reduce((drawn, p) => p.draw(...frame) || drawn, false),
  };
};
