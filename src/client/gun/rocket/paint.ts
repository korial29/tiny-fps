// The rocket launcher's finishes: blue steel greys and one orange part. The painted parts are on
// GLOSS: drawn worn (Draw.w), the shader scuffs them with grime, chips and scratches, as the Hunter's pistol.
import { blend } from '../../shape/vec';
import { GLOSS } from '../../mesh';
import type { Paint } from '../loft';

/** A flat colour, darker where it faces down, on `layer`. */
const coat =
  (rgb: number[], layer: number = GLOSS): Paint =>
  (_, n) => {
    const [r, g, b] = blend(
      rgb.map(c => c * 0.55),
      rgb,
      Math.min(1, n[1] * 0.6 + 0.7),
    );
    return [r, g, layer, b];
  };
/** The collar's blue steel grey, the plate's lighter one, and the rail: the one orange part. */
export const slate = coat([0.22, 0.245, 0.285]);
export const plate = coat([0.2, 0.22, 0.25]);
export const orange = coat([0.62, 0.2, 0.035]);
// Off GLOSS: the shader chips curved parts the most, which ate these two up.
export const tube = coat([0.06, 0.064, 0.1], -1);
export const black = coat([0.04, 0.043, 0.046]);
/** Bare steel (the fins, the trough's wall), and the dark steel of the grips. */
export const steel = coat([0.4, 0.41, 0.425]);
export const gunmetal = coat([0.085, 0.085, 0.09]);
/** The vents' ribs, worn bright. */
export const vent = coat([0.26, 0.27, 0.265], -1);
/** The insides nobody lights. */
export const hollow: Paint = () => [0.008, 0.009, -1, 0.009];
/** The plate's and the rail's printed marks: dark, and pale grey stencils. */
export const ink: Paint = () => [0.035, 0.04, -1, 0.045];
export const pale: Paint = () => [0.5, 0.53, -1, 0.55];
/** A rocket's matte grey body, its dark nose and its orange band, off GLOSS. */
export const matte = coat([0.34, 0.35, 0.36], -1);
export const nose = coat([0.06, 0.063, 0.07], -1);
export const band = coat([0.8, 0.28, 0.04], -1);
