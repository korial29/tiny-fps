// The ninja's projectiles in flight (the user, 2026-11-30): solid, lit, casting no light, each its
// own model along its way: the shuriken spinning flat, the kunai turning about its length, the
// arrow straight. The kusarigama's chain and weight are reeling()'s. The tracer draws them with the disc (Tracer.solids()).
import {
  ARROW,
  ARROW_FULL,
  HOOK,
  HOOKED,
  HOOK_FAST,
  KUNAI,
  SHURIKEN,
} from '../../shared/ninja/constants';
import { add, aim, mix, place, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { arrow, kunai, shuriken } from './arms';
import { TIED, plumb } from './kusarigama/draw';
import { chain } from './kusarigama/chain';

/** Turns a second: a shuriken's spin, a kunai's roll. */
export const SPIN = { shuriken: 4.5, kunai: 2 };

/** Appends the flying projectile of `power` at `p` going along the unit `d`, at `clock` seconds. */
export const flying = (out: Out, p: Vec3, d: Vec3, power: number, clock: number) => {
  // Its frame: forward along the flight, up as near the world's up as it can be.
  const side: Vec3 = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [-d[2], 0, d[0]];
  const [r, u, f] = aim(d, side);
  const roll = (a: number): [Vec3, Vec3, Vec3] => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [
      r.map((v, i) => v * c + u[i] * s) as Vec3,
      u.map((v, i) => v * c - r[i] * s) as Vec3,
      f,
    ];
  };
  if (power === SHURIKEN) {
    // Flat, spun about its own up.
    const a = clock * SPIN.shuriken * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const rs = r.map((v, i) => v * c - f[i] * s) as Vec3;
    const fs = f.map((v, i) => v * c + r[i] * s) as Vec3;
    place(out, shuriken(1), p, [rs, u, fs], [0, 0, 0], 1.25);
  } else if (power === KUNAI) {
    place(out, kunai(1), p, roll(clock * SPIN.kunai * Math.PI * 2), [0, 0, 0.12], 1.15);
  } else if (power >= ARROW && power <= ARROW_FULL) {
    // Its head at the ball: the shaft behind it.
    place(out, arrow(1), p, [r, u, f], [0, 0, -0.81], 1);
  }
};

/**
 * Appends the kusarigama's chain out of the hand `hand` to its weight at `p`, seen from `eye`: a
 * little slack going out, taut with a foe on it or on a wall, loose coming back empty.
 */
export const reeling = (out: Out, hand: Vec3, p: Vec3, power: number, eye: Vec3) => {
  const to = sub(p, hand);
  const l = Math.hypot(...to);
  if (l < 0.05) {
    return;
  }
  const d = unit(to);
  const sag = power === HOOKED || power === HOOK_FAST ? 0 : l * (power === HOOK ? 0.025 : 0.045);
  // The weight's point at the ball, its tail on the chain.
  const tail = add(p, mix([0, 0, 0], d, -Math.min(TIED, l)));
  chain(out, hand, tail, sag, eye);
  plumb(out, tail, d, 1);
};
