import { RAMP, RAMP_BENDS, RAMP_TOP, RAMP_Z, rampTop } from '../../shared/beach';
import { noise } from '../../shared/relief';
import type { V } from './types';
import { TEX } from '../../shared/types';
import { DULL } from '../paint';
import { MID, RAW, SOOT, GIRDER, sm, tex, loft, bar } from './common';
import { sheet, ragged } from './hull';
import { FOIL } from './wings';

// ---------------------------------------------------------------------------------------------
// The buggies' way up (the user, 2026-11-30), on the map's rows (shared/beach/ramp.ts): a piece of
// wing torn off in the crash and fallen across from the wing to the back.
// Its span runs up the slope and its chord across, as thin as the wing's tip; burnt in blotches,
// its two broken ends open and black, the lower one's spar out and its skin torn onto the wing.

/** Its skin: dull brushed steel (the containers'), the paint gone in the fire, brushed along the span. */
const PLATES = tex(TEX.STEEL + DULL, 0.75, 1, true);

/** The aerofoil's thickness under its top, within the map's plank (RAMP.thick). */
const DEPTH = 0.26;

/** A piece (red's with s = 1): from the back's edge down to the wing. */
export const ramp = (s: number) => {
  const [x0, x1] = RAMP.x;
  // Its bends, and stations between for the burns' blotches.
  const zs = RAMP_BENDS.flatMap((z, i) =>
    i ? [0.25, 0.5, 0.75, 1].map(t => RAMP_BENDS[i - 1] + (z - RAMP_BENDS[i - 1]) * t) : [z],
  );
  const at = (z: number, u: number, t: number): V => [
    x0 + (x1 - x0) * u,
    rampTop(z) - t * DEPTH,
    MID + s * (z - MID),
  ];
  // Burnt in blotches, darker toward each broken end.
  const lit = (p: V) => {
    const d = Math.min(
      Math.abs(p[2] - MID) - (RAMP_TOP - MID),
      RAMP_Z - Math.abs(p[2] - MID) + MID,
    );
    const char = sm((noise(p[0] / 1.1, p[2] / 1.1, 29) - 0.45) / 0.25);
    return (0.07 + 0.68 * char) * (0.3 + 0.7 * sm(d / 3));
  };
  sheet(
    zs.map(z => FOIL.map(([u]) => at(z, u, 0))),
    () => PLATES,
    lit,
    s < 0,
  );
  sheet(
    RAMP_BENDS.map(z => FOIL.map(([u, t]) => at(z, u, t))),
    () => RAW,
    p => 0.5 * lit(p),
    s > 0,
  );
  // The broken ends: the section open and black; at the lower a spar out of it, the top skin torn.
  for (const [z, d] of [
    [RAMP_TOP, -1],
    [RAMP_Z, 1],
  ]) {
    const [p, q] = [0, 1].map(e => FOIL.map(([u, t]) => at(z, u, e * t)));
    const c = at(z - 3 * d, 0.5, 0.5);
    loft(p, q, () => SOOT, c);
    if (d > 0) {
      ragged(
        p.filter((_, i) => i % 2 == 0),
        [0, -0.1, s * 0.3],
        at(z, 0.5, 9),
      );
      bar(at(z - 0.3 * d, 0.4, 0.5), at(z + 0.35 * d, 0.41, 0.55), 0.12, GIRDER, 0.5 * DEPTH);
    }
  }
};
