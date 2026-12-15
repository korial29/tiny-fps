// The plasma pistol's chrome (the user, 2026-12-15: "un aspect gris chromé avec rayures", a scratched
// chrome grey instead of the dark satin violet). Its glows, its dark recesses and its screen keep
// their own paints.
import { SHINE } from '../../mesh';
import { blend } from '../../shape/vec';
import type { Paint } from '../loft';
import { CHROME, GUNMETAL } from './data';

/** Polished metal from `lo` facing down to `hi` facing up, `dark` of the way back toward `lo`; with the sky's reflection (SHINE). */
const polished =
  ([lo, hi]: number[][]) =>
  (dark = 0): Paint =>
  (_, n) => {
    const [r, g, b] = blend(blend(lo, hi, Math.max(n[1], 0) ** 1.5 * 0.8), lo, dark);
    return [r, g, SHINE, b];
  };

/** The bright chrome grey of the body, the hull and their small parts. */
export const chromed = polished(CHROME);
/** The darker gunmetal of the grip under the hand and of the trigger. */
export const gunmetal = polished(GUNMETAL);
