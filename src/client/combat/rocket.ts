// The rocket launcher's volleys on screen: the own ones flown as the host flies them, the others'
// drawn between the places the snapshots gave. No DOM.
import { RECOIL } from '../../shared/constants/guns';
import { soar } from '../../shared/rocket/flight';
import type { Flying } from '../../shared/plasma';
import type { World } from '../../shared/world';
import type { Audio } from '../audio';
import type { Tracer } from '../beams';
import type { Vec3 } from '../mesh';
import { SOUND } from '../sfx/sounds';

/** The pitch a volley throws the look up by (radians), and the own view's shake (Effects.fire()). */
export const ROCKET_KICK = 2 * RECOIL;
export const ROCKET_SHAKE = 3;

/**
 * Flies the own rocket or grenade `b` on along `path`, a place a tick, to the tick `n` at least.
 * True once it is over: burst, or out of range.
 */
export const extend = (world: World, b: Flying, path: Vec3[], n: number): boolean => {
  while (!b.burst && b.left > 0 && path.length <= n) {
    soar(world, b, []);
    path.push([b.x, b.y, b.z]);
  }
  return b.burst || b.left <= 0;
};

/** Where another's was at `t` (ms), and the way it went, from the places `trace` the snapshots gave. */
export const along = (trace: [number, Vec3][], t: number): [at: Vec3, d: Vec3] => {
  while (trace.length > 2 && trace[1][0] <= t) {
    trace.shift();
  }
  const [a, b] = [trace[0], trace[1] ?? trace[0]];
  const k = b[0] > a[0] ? Math.min(Math.max((t - a[0]) / (b[0] - a[0]), 0), 1) : 0;
  const to = b[1].map((c, i) => c - a[1][i]);
  const n = Math.hypot(...to);
  return [
    a[1].map((c, i) => c + to[i] * k) as Vec3,
    n ? (to.map(c => c / n) as Vec3) : ([0, 1, 0] as Vec3),
  ];
};

/** A volley leaves the muzzle `from`, heard at `at` (the own when not given): a flash and a hollow thump, the rifle launcher's for now. */
export const launched = (
  tracer: Pick<Tracer, 'flash'>,
  audio: Pick<Audio, 'play'>,
  from: Vec3,
  at?: Vec3,
) => {
  tracer.flash(from, !at, 1);
  audio.play(SOUND.TACKLE, at, at ? -0.9 : -3.1, 0.5);
  audio.play(SOUND.DASH, at, at ? -4 : -7, 0.6);
};
