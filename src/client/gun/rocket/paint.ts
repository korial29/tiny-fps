// The rocket launcher's finishes. The painted parts are on GLOSS: drawn worn (Draw.w), the shader
// scuffs them with grime, chips and scratches, as the Hunter's pistol.
import { GLOSS } from '../../mesh';
import { mix } from '../loft';
import type { Paint } from '../loft';

/** A flat colour, darker where it faces down, on `layer`. */
const coat =
  (rgb: number[], layer: number = GLOSS): Paint =>
  (_, n) => {
    const [r, g, b] = mix(
      rgb.map(c => c * 0.55),
      rgb,
      Math.min(1, n[1] * 0.6 + 0.7),
    );
    return [r, g, layer, b];
  };
/** The collar's near black green, the rail's plainer one, the warning plate's yellow. */
export const green = coat([0.034, 0.068, 0.04]);
export const rail = coat([0.085, 0.19, 0.095]);
export const yellow = coat([0.6, 0.36, 0.065]);
// Off GLOSS: the shader chips curved parts the most, which ate these two up.
export const tube = coat([0.06, 0.064, 0.1], -1);
export const black = coat([0.04, 0.043, 0.046]);
/** Bare steel (the fins, the trough's wall), and the dark steel of the grips. */
export const steel = coat([0.42, 0.395, 0.37]);
export const gunmetal = coat([0.085, 0.085, 0.09]);
/** The vents' ribs, worn bright. */
export const vent = coat([0.26, 0.27, 0.265], -1);
/** The insides nobody lights. */
export const hollow: Paint = () => [0.008, 0.009, -1, 0.009];
/** The plate's and the rail's printed marks. */
export const ink: Paint = () => [0.07, 0.045, -1, 0.02];
export const pale: Paint = () => [0.5, 0.54, -1, 0.48];
export const amber: Paint = () => [0.75, 0.5, -1, 0.07];
/** A rocket's white body, its red nose and its bands. */
export const white = coat([0.74, 0.72, 0.68], -1);
export const red = coat([0.75, 0.07, 0.025], -1);
