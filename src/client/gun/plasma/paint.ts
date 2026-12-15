// The plasma pistol's chrome (the user, 2026-12-15: "un aspect gris chromé avec rayures", a scratched
// chrome grey instead of the dark satin violet). Its glows, its dark recesses and its screen keep
// their own paints.
import { GILT } from '../../mesh';
import { blend } from '../../shape/vec';
import type { Paint } from '../loft';
import { CHROME, GUNMETAL } from './data';

/**
 * Polished metal from `lo` facing down through `mid` on its sides to `hi` facing up, `dark` of the
 * way back toward `lo`. On GILT's layer: the sky's brightness, not its blue, is reflected in it,
 * times its own grey (on SHINE's its flanks turned the blue of the horizon, the user, 2026-12-15).
 * Its sides warmer than grey: they are lit by the sky's blue, and read grey under it.
 */
const polished =
  ([lo, mid, hi]: number[][]) =>
  (dark = 0): Paint =>
  (_, n) => {
    const c = n[1] < 0 ? blend(mid, lo, -n[1]) : blend(mid, hi, n[1] ** 1.5);
    const [r, g, b] = blend(c, lo, dark);
    return [r, g, GILT, b];
  };

/** The bright chrome grey of the body, the hull and their small parts. */
export const chromed = polished(CHROME);
/** The darker gunmetal of the grip under the hand and of the trigger. */
export const gunmetal = polished(GUNMETAL);
