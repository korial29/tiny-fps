// The flak shotgun's finishes: polished brushed steel, walnut with its grain and rubber.
import { blend } from '../../shape/vec';
import { BRUSHED, SHINE, WALNUT } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Paint } from '../loft';
import { BRUSH_ALONG, BRUSH_BASE, WOOD_ALONG, WOOD_BASE } from './glsl';
import { BORE } from './data';

export { BORE } from './data';

/** Bright polished steel, lighter facing up: the guard and the small parts. */
export const polish: Paint = (_, n) => {
  const [r, g, b] = blend([0.3, 0.31, 0.33], [0.55, 0.56, 0.59], (n[1] + 1) / 2);
  return [r, g, SHINE, b];
};
/** The edges of the plates, rubbed bright. */
export const worn: Paint = () => [0.62, 0.63, SHINE, 0.66];
/** Steel lines cut into it: the scroll engraving. */
export const engrave: Paint = (_, n) => {
  const [r, g, b] = blend([0.03, 0.03, 0.035], [0.07, 0.07, 0.08], (n[1] + 1) / 2);
  return [r, g, -1, b];
};
/** The dark steel of the triggers and of the grooves between the plates. */
export const dark: Paint = (_, n) => {
  const [r, g, b] = blend([0.035, 0.035, 0.04], [0.11, 0.11, 0.12], (n[1] + 1) / 2);
  return [r, g, SHINE, b];
};
/** The breech's two faces, matt: they turn up to the sky as it is broken open, and polished ones shone white. */
export const face: Paint = () => [0.14, 0.145, -1, 0.155];
/** The butt pad's black rubber. */
export const rubber: Paint = () => [0.045, 0.045, -1, 0.05];
export const bore: Paint = () => [BORE[0], BORE[1], -1, BORE[2]];

/**
 * Brushed polished steel (BRUSHED), its brushing along the gun (-z) round the axis through (`cx`,
 * `cy`) (model x, y): the shader draws its streaks and long highlight from where each vertex lies
 * round that axis, which its colour carries (glsl.ts). `sx` -1 mirrors it, so that the seam of the
 * angle lies on the inner side of the left barrel too.
 */
export const brushed =
  (cx: number, cy: number, sx = 1): Paint =>
  p => [
    BRUSH_BASE[0] + sx * (p[0] - cx),
    BRUSH_BASE[1] + p[1] - cy,
    BRUSHED,
    BRUSH_BASE[2] - BRUSH_ALONG * p[2],
  ];

/**
 * Walnut (WALNUT), its grain along `along` (a unit vector) from `o`: the shader draws its rings,
 * figure and pores from where each vertex lies in the wood, across the grain (along `across`), deep
 * into it (x) and along it, which its colour carries (glsl.ts).
 */
export const grained =
  (o: Vec3, along: Vec3, across: Vec3): Paint =>
  p => {
    const [x, y, z] = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
    return [
      WOOD_BASE[0] + x * across[0] + y * across[1] + z * across[2],
      WOOD_BASE[1] + x,
      WALNUT,
      WOOD_BASE[2] + WOOD_ALONG * (x * along[0] + y * along[1] + z * along[2]),
    ];
  };
