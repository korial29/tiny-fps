import type { PlayerState } from '../../shared/types';

/**
 * Display-only shares of a tick, never on the wire nor in the simulation: the charge and the nock
 * eased between two states (two ticks of the own player, two snapshots of another), so that a frame
 * drawn between them shows the bow drawn between them. The integer `charge` and `reload` stay as
 * the simulation has them; the bow's draw and nock read these instead (the user, 2026-12-06: the
 * string moved in steps, one a tick, at any display rate).
 */
export interface Eased {
  /** The charge (ticks), fractional, while it grows from `a` to `b`. */
  chargeAt?: number;
  /** The nock's countdown (ticks), fractional, while it runs down from `a` to `b`. */
  reloadAt?: number;
}

/**
 * The bow's charge and nock a share `t` of the way from `a` to `b`: eased only while the charge
 * grows or the nock counts down; a loose, a new arrow or another use of the byte keeps `b`'s.
 */
export const easeBow = (a: PlayerState, b: PlayerState, t: number): Eased => {
  const out: Eased = {};
  const [ca, cb] = [a.charge ?? 0, b.charge ?? 0];
  if (cb > ca && t < 1) {
    out.chargeAt = ca + (cb - ca) * t;
  }
  const [ra, rb] = [a.reload ?? 0, b.reload ?? 0];
  if (rb > 0 && ra > rb && t < 1) {
    out.reloadAt = ra + (rb - ra) * t;
  }
  return out;
};

/** The charge the bow is drawn with: eased between ticks when it grows (easeBow()). */
export const chargeOf = (p: PlayerState & Eased) => p.chargeAt ?? p.charge ?? 0;

/** The nock's countdown the bow is drawn with: eased between ticks while it runs (easeBow()). */
export const reloadOf = (p: PlayerState & Eased) => p.reloadAt ?? p.reload ?? 0;
