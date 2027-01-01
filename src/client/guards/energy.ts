// The passes over the finished scene of a map where the guards are met (Decor.lasers), one after the other: what the special attacks of
// their chief leave, the blades of the halberds, and in the caves the light of the third weapon in their plain (caves/dead/).
import type { World } from '../../shared/world';
import type { LaserPass } from '../render/scene';
import type { Targets } from '../render/types';

type Make = (
  gl: WebGL2RenderingContext,
  world: World,
  target: Pick<Targets, 'layers' | 'art'>,
) => LaserPass;

export const energy =
  (...makes: Make[]): Make =>
  (gl, world, target) => {
    const all = makes.map(make => make(gl, world, target));
    return {
      setup: () => all.forEach(p => p.setup()),
      draw: (...frame) => all.reduce((drawn, p) => p.draw(...frame) || drawn, false),
    };
  };
