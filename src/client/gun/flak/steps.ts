// When each part of the flak shotgun's reload happens, after the super shotgun of the reference video
// (the user, 2026-12-04), and how far its barrels and its shells have moved by then. No DOM.
import { clamp } from '../loft';
import { FLAK_SCALE } from './shape';

export const ease = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** `t` from `a` to `b` as 0 to 1. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

/** How far the barrels tip open to reload, radians: the chambers up out of the action, their mouths to the eye. */
export const FLAK_OPEN = (56 * Math.PI) / 180;
/**
 * The moments of a reload, as shares of it (FLAK_RELOAD). It starts as the last shell is fired, so
 * its first quarter is the shot's recoil; a reload asked for with R spends it on the top lever. Then
 * the barrels drop (`drop`) wide open (`open`), the spent shells are thrown out on the way
 * (`eject`), the left hand is in the pouch (`pouch`), leaves it with two new shells (`taken`), has
 * them behind the chambers (`brought`), pushes them home (`home`), the gun is flicked up (`flick`)
 * and snaps shut (`shut`), and the hand is back on the fore-end (`back`).
 */
export const FLAK_STEPS = {
  drop: 0.225,
  open: 0.295,
  eject: 0.268,
  pouch: 0.32,
  taken: 0.36,
  brought: 0.55,
  home: 0.635,
  flick: 0.705,
  shut: 0.76,
  back: 0.86,
};
/** The same for the hand at the pouch (fetched()): off the fore-end, at the pouch, out of it, at the breech. */
export const FLAK_FETCH: [number, number, number, number] = [
  FLAK_STEPS.drop + 0.015,
  FLAK_STEPS.pouch,
  FLAK_STEPS.taken,
  FLAK_STEPS.brought,
];
/** How far the left hand is off the fore-end at `s` of a reload, 0 to 1: from the break open until the gun is shut. */
export const handOff = (s: number): number => {
  const { drop, open, home, shut, back } = FLAK_STEPS;
  return s < 0 ? 0 : s < home ? ease(span(s, drop, open)) : 1 - ease(span(s, shut, back));
};
/** The reload's sounds, as shares of it: the lever and the break open, the shells pushed home, the snap shut. */
export const FLAK_CUES = [FLAK_STEPS.drop, FLAK_STEPS.home - 0.01, FLAK_STEPS.shut - 0.01];

/** How far the barrels swing back off their stop as they drop open on it (a share of FLAK_OPEN). */
const BOUNCE = 0.09;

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
