import type { Crossing } from '../assault/approach/pass';
import type { Vec3 } from '../mesh';
import type { Programs } from '../render/programs';

/** How much of the storm's rain a level of the Details option draws: the share of its drops and of its splashes. */
export interface RainBudget {
  drops: number;
  splashes: number;
}

/** A map's weather as the renderer drives it (render/weather.ts), made with it by Decor.weather. */
export interface WeatherPass {
  /** Makes what GL owns, on creation and on a restored context: `map` draws the scenery's depth seen by the matrix it is given. */
  setup(map: (m: Float32Array) => void): void;
  /** The rain drawn from the next frame on, or none. */
  rain(budget: RainBudget | undefined): void;
  /** Sets the scene's light and sky for the time `now` (s): a strike's flash, none when `still` (a picture); one ahead stands where `yaw` looks. */
  light(now: number, still: boolean, yaw: number): void;
  /**
   * Blends the sunbeam and the rain over the frame, its view `vp` from `eye`, a pixel `px` radians wide; the array, the
   * program and the blending are its own after. `sea`: the landing's clock, for the shells that fall in the sea.
   */
  draw(vp: Float32Array, eye: Vec3, px: number, now: number, sea?: Crossing): void;
}

/** What makes it (Decor.weather). */
export type WeatherMaker = (
  gl: WebGL2RenderingContext,
  uni: Programs['uni'],
  target: { layers: number },
) => WeatherPass;
