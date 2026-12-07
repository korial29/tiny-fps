// The colours and materials the gun models are painted with.
import { blend } from '../shape/vec';
import { SHINE } from '../mesh';
import { clamp } from '../../shared/maths/clamp';
import type { Paint } from './loft';
import { ARC, DEEP, GLOW, SHEEN, TEAL, VIOLET } from './data/paint';

// The names importers take from here.
export { ARC, CERAMIC, DARK, EMBER, GLOW } from './data/paint';

/**
 * Violet metal that is lit by its normal: light where it faces up, dark where it faces down, and
 * shifting toward blue along the way to the muzzle, as an iridescent finish does. Returns [r, g, layer, b].
 */
export const metal =
  (dark = 0): Paint =>
  (p, n) => {
    const c = blend(
      blend(VIOLET, TEAL, clamp(-p[2] * 5 - 0.3) * 0.8),
      SHEEN,
      Math.max(n[1], 0) ** 1.5 * 0.7,
    );
    const [r, g, , b] = blend(
      [...c.slice(0, 2), 0, c[2]],
      [...DEEP.slice(0, 2), 0, DEEP[2]],
      clamp(-n[1] * 0.5 + dark),
    );
    return [r, g, SHINE, b];
  };
export const glow: Paint = () => [GLOW[0], GLOW[1], -2, GLOW[2]];

export const arcing: Paint = () => [ARC[0], ARC[1], -2, ARC[2]];
export const dim: Paint = () => [ARC[0] * 0.3, ARC[1] * 0.3, -2, ARC[2] * 0.3];
/** The capsule's core of lightning: violet, less than a spark. */
export const core: Paint = () => [ARC[0] * 0.45, ARC[1] * 0.3, -2, ARC[2] * 0.6];
/** Paint lit by its normal, from `lo` facing down to `hi` facing up. */
export const shade =
  (lo: number[], hi: number[]): Paint =>
  (_, n) => {
    const [r, g, b] = blend(lo, hi, Math.max(n[1], 0) ** 1.5 * 0.8);
    return [r, g, SHINE, b];
  };
/** Polished grey metal, for the rifle's housing. */
export const chrome = shade([0.16, 0.17, 0.18], [0.66, 0.68, 0.72]);
/** Dark gunmetal, and the copper of the coils. */
export const steel = shade([0.07, 0.075, 0.09], [0.42, 0.45, 0.52]);
export const copper = shade([0.3, 0.12, 0.05], [1, 0.58, 0.32]);
/** The rail gun's olive drab receiver, its wooden stock, its red cables and its ceramic insulators. */
export const drab = shade([0.1, 0.1, 0.05], [0.5, 0.48, 0.26]);
export const wood = shade([0.15, 0.07, 0.03], [0.55, 0.32, 0.15]);
export const cable = shade([0.18, 0.02, 0.02], [0.75, 0.12, 0.08]);
