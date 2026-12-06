// When each part of the flak shotgun's reload happens, after the super shotgun of the reference video
// (the user, 2026-12-04), and how far its barrels and its shells have moved by then. No DOM.
import { ease, span } from '../../shape/ease';
import { FLAK_SCALE } from './shape';
import { BOUNCE, FLAK_OPEN, FLAK_STEPS } from './data';

// The names importers take from here.
export { FLAK_CUES, FLAK_FETCH, FLAK_OPEN, FLAK_STEPS } from './data';

/** How far the left hand is off the fore-end at `s` of a reload, 0 to 1: from the break open until the gun is shut. */
export const handOff = (s: number): number => {
  const { drop, open, home, shut, back } = FLAK_STEPS;
  return s < 0 ? 0 : s < home ? ease(span(s, drop, open)) : 1 - ease(span(s, shut, back));
};

/**
 * How far the barrels are open at `s` of a reload (0 to 1; -1 none), radians: they fall open faster
 * and faster, bounce on their stop, and are thrown shut by the flick.
 */
export const opening = (s: number): number => {
  const { drop, open, flick, shut } = FLAK_STEPS;
  if (s <= drop || s >= shut) {
    return 0;
  }
  if (s < open) {
    return FLAK_OPEN * span(s, drop, open) ** 1.7;
  }
  const t = (s - open) / 0.04;
  const off = t < 3 ? BOUNCE * Math.exp(-1.1 * t) * Math.abs(Math.sin(Math.PI * t)) : 0;
  return FLAK_OPEN * (1 - off) * (1 - span(s, flick, shut) ** 1.8);
};

/**
 * How far the shells stand out of their chambers at `s` of a reload, metres along the bores: the
 * spent ones drawn out by the extractor as the barrels open and thrown out (eject), the new ones
 * from 7 cm out, pushed home by `home`; as much longer as the gun and its shells are drawn.
 */
export const shellsOut = (s: number): number => {
  const { drop, eject, brought, home } = FLAK_STEPS;
  return s < 0
    ? 0
    : FLAK_SCALE[2] *
        (s < eject
          ? 0.035 * span(s, drop + 0.02, eject) ** 2
          : 0.07 * (1 - ease(span(s, brought, home))));
};
