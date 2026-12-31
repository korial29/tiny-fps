// The ninja's projectiles in flight (the user, 2026-11-30): solid, lit, casting no light, each its
// own model along its way: the shuriken spinning flat, the arrow straight; the crossbow's bolt of
// energy too, its glow and its light the tracer's (beams/). The kusarigama's
// chain and weight are reeling()'s. The tracer draws them with the disc (Tracer.solids()).
import { QUARREL } from '../../shared/crossbow/constants';
import { ARROW, ARROW_FULL, HOOK, HOOKED, HOOK_FAST, SHURIKEN } from '../../shared/ninja/constants';
import { add, aim, mix, place, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { ARROW_BACK, FLYING_SHURIKEN, SHORT, SPIN, SAG_OUT, SAG_BACK } from './data/flight';
import { kit } from '../classes/kit';

/** Appends the flying projectile of `power` at `p` going along the unit `d`, at `clock` seconds. */
export const flying = (out: Out, p: Vec3, d: Vec3, power: number, clock: number) => {
  // Its frame: forward along the flight, up as near the world's up as it can be.
  const side: Vec3 = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [-d[2], 0, d[0]];
  const [r, u, f] = aim(d, side);
  if (power === SHURIKEN) {
    // Flat, spun about its own up.
    const a = clock * SPIN.shuriken * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const rs = r.map((v, i) => v * c - f[i] * s) as Vec3;
    const fs = f.map((v, i) => v * c + r[i] * s) as Vec3;
    place(out, kit.ninja.shuriken(1), p, [rs, u, fs], [0, 0, 0], FLYING_SHURIKEN);
  } else if (power === QUARREL) {
    place(out, kit.ninja.quarrel(1), p, [r, u, f], [0, 0, 0], 1);
  } else if (power >= ARROW && power <= ARROW_FULL) {
    // Its head at the ball: the shaft behind it.
    place(out, kit.ninja.arrow(1), p, [r, u, f], [0, 0, ARROW_BACK], 1);
  }
};

/**
 * Appends the kusarigama's chain out of the hand `hand` to its weight at `p`, seen from `eye`: a
 * little slack going out, taut with a foe on it or on a wall, loose coming back empty.
 */
export const reeling = (out: Out, hand: Vec3, p: Vec3, power: number, eye: Vec3) => {
  const to = sub(p, hand);
  const l = Math.hypot(...to);
  if (l < SHORT) {
    return;
  }
  const d = unit(to);
  const sag =
    power === HOOKED || power === HOOK_FAST ? 0 : l * (power === HOOK ? SAG_OUT : SAG_BACK);
  // The weight's point at the ball, its tail on the chain.
  const tail = add(p, mix([0, 0, 0], d, -Math.min(kit.ninja.TIED, l)));
  kit.ninja.chain(out, hand, tail, sag, eye);
  kit.ninja.plumb(out, tail, d, 1);
};
