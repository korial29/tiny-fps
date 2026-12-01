// The flak shotgun's finishes: bright brushed steel, dark collars, walnut with its grain, brass, rubber and the embers.
import { BRUSHED, SHINE, WALNUT } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { mix } from '../loft';
import type { Paint } from '../loft';
import { BRUSH_ALONG, BRUSH_BASE, WOOD_ALONG, WOOD_BASE } from './glsl';

/**
 * Bright polished steel, brushed (the user: bright grey, not dark): about (0.66, 0.67, 0.69) on a
 * side, lighter facing up, darker facing down, with a faint brushing along the barrels.
 */
export const polish: Paint = (p, n) => {
  const [r, g, b] = mix([0.5, 0.51, 0.53], [0.84, 0.85, 0.87], (n[1] + 1) / 2);
  const k = 1 + 0.035 * Math.sin(p[0] * 1300 + p[1] * 900);
  return [r * k, g * k, SHINE, b * k];
};
/** Steel lines cut into it: the scroll engraving and the rib's flutes. */
export const engrave: Paint = (_, n) => {
  const [r, g, b] = mix([0.12, 0.12, 0.13], [0.24, 0.24, 0.25], (n[1] + 1) / 2);
  return [r, g, SHINE, b];
};
/** The dark of the collars, the muzzle rings, the lever and the triggers: (0.06, 0.06, 0.065) polished. */
export const dark: Paint = (_, n) => {
  const [r, g, b] = mix([0.035, 0.035, 0.04], [0.11, 0.11, 0.12], (n[1] + 1) / 2);
  return [r, g, SHINE, b];
};
/** The bores, near black. */
export const BORE = [0.008, 0.008, 0.01];
export const brass: Paint = (_, n) => {
  const [r, g, b] = mix([0.42, 0.3, 0.1], [0.95, 0.74, 0.36], (n[1] + 1) / 2);
  return [r, g, SHINE, b];
};
/** The butt pad's black rubber. */
export const rubber: Paint = () => [0.045, 0.045, -1, 0.05];
export const bore: Paint = () => [BORE[0], BORE[1], -1, BORE[2]];
/** The ember slits on the collars: dim orange that blooms (unlit), a faint glow, not a light. */
export const ember: Paint = () => [0.9 * 1.2, 0.22 * 1.2, -2, 0.03 * 1.2];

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
