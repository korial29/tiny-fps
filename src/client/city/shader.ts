// What Highline's look brings to the scene's shaders (render/scenery/types.ts SceneryShader), with
// its chunk (highline/highline.ts, Decor.shader): the city's define on a map drawn as the city
// (townly()), after the program's others. Its surfaces' GLSL is Decor.city's.
import type { SceneryShader } from '../render/scenery/types';
import { townly } from './scenery';

export const CITY_SHADER: SceneryShader = {
  late: (def, land) => (townly(def) && land ? '#define CITY\n' : ''),
};
