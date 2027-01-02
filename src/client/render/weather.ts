// A map's weather in the renderer (Decor.weather, which its chunk brings: the landing's storm, weather/): its light set
// before each frame, its rain blended over the scene. A map without one: nothing is asked, drawn or allocated.
import type { Crossing } from '../assault/approach/pass';
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import type { RainBudget } from '../weather/types';
import type { Buffers } from './buffers';
import type { Ground } from './ground';
import type { Programs } from './programs';
import type { Decor } from './scene';
import type { Targets } from './types';

/** `world` in its Decor's light (Decor.air), for what reads the light of the map itself. */
export const aired = (world: World, { air }: Decor): World =>
  air ? { ...world, def: { ...world.def, ...air } } : world;

export const createWeather = (
  gl: WebGL2RenderingContext,
  d: Decor,
  P: Programs,
  G: Ground,
  B: Buffers,
  T: Pick<Targets, 'layers'>,
) => {
  const pass = d.weather?.(gl, P.uni, T);
  /** Where the roofs' map picks the dressing's steps from (detail/steps.ts): any, they are one height. */
  const over: Vec3 = [83, 30, 60];
  return {
    /** Makes what GL owns: on creation and on a restored context, with the frame's array and the land's program in use after. */
    setup: () =>
      pass?.setup(m => {
        gl.bindVertexArray(B.main);
        P.use(P.shade);
        P.uni('uniformMatrix4fv', 'm', false, m);
        G.map(m, over, true, 1, true);
      }),
    rain: (budget: RainBudget | undefined) => pass?.rain(budget),
    light: (now: number, still: boolean, yaw: number) => pass?.light(now, still, yaw),
    /** Draws what is in its air; true when it left its own array and program bound. */
    draw: (vp: Float32Array, eye: Vec3, px: number, now: number, sea?: Crossing) => {
      pass?.draw(vp, eye, px, now, sea);
      return !!pass;
    },
  };
};
