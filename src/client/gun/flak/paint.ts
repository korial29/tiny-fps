// The flak shotgun's finishes: worn bare steel, walnut with its grain and rubber.
import { BRUSHED, GLOSS, WALNUT } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { mix } from '../loft';
import type { Paint } from '../loft';
import { BRUSH_ALONG, BRUSH_BASE, WOOD_ALONG, WOOD_BASE } from './glsl';

/** Worn bare steel, a warm grey, lighter facing up: the guard and the small parts. */
export const polish: Paint = (_, n) => {
  const [r, g, b] = mix([0.2, 0.19, 0.175], [0.46, 0.445, 0.42], (n[1] + 1) / 2);
  return [r, g, GLOSS, b];
};
/** The edges of the plates, rubbed bright. */
export const worn: Paint = () => [0.52, 0.5, GLOSS, 0.465];
/** Steel lines cut into it: the scroll engraving. */
export const engrave: Paint = (_, n) => {
  const [r, g, b] = mix([0.07, 0.06, 0.05], [0.14, 0.125, 0.105], (n[1] + 1) / 2);
  return [r, g, GLOSS, b];
};
/** The dark steel of the triggers and of the grooves between the plates. */
export const dark: Paint = (_, n) => {
  const [r, g, b] = mix([0.04, 0.037, 0.034], [0.12, 0.112, 0.1], (n[1] + 1) / 2);
  return [r, g, GLOSS, b];
};
/** The bores, near black. */
export const BORE = [0.008, 0.008, 0.01];
/** The breech's two faces, matt: they turn up to the sky as it is broken open, and polished ones shone white. */
export const face: Paint = () => [0.15, 0.145, -1, 0.135];
/** The butt pad's black rubber. */
export const rubber: Paint = () => [0.045, 0.045, -1, 0.05];
export const bore: Paint = () => [BORE[0], BORE[1], -1, BORE[2]];

/**
 * Worn steel (BRUSHED), its brushing along the gun (-z) round the axis through (`cx`,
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
