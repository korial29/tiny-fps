// The rocket launcher in a hand: its fixed part, the drum turned as it loads, the rockets in it and in the trough.
import { add, place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { axis, mul, turn } from '../../rig';
import type { Quat } from '../../rig';
import { ID, ORIGIN, mesh } from '../../render/store';
import type { Pieces } from '../../render/store';
import type { Out } from '../../verts';
import { axes } from '../reload';
import { REACH, SIXTH } from './constants';
import { REST, rocketAt } from './cycle';
import type { Cycle } from './cycle';
import { DRUM_AT, drum } from './drum';
import { drumFull, launcher } from './launcher';
import { cutOf, rocket } from './rocket';
import { lights } from './screen';

/** The gun's axes [right, up, forward] in the hand's own space, as reload.ts's axes() gives them. */
type Axes = Vec3[];
/**
 * The launcher's axes in an unturned hand (kind 5). The stored parts are built in them, whoever
 * draws first: the load's warm-up (warm.ts) once built them in the world's axes, and the own view
 * then showed the launcher upright, its rockets alone in sight (2026-12-20).
 */
const HAND: Axes = axes(ID, 5);

/**
 * Appends the launcher whose grip is at `at` with axes `ax`, `k` times its size, its drum as `c`
 * has it, and its screen's lights if `ammo` is given: one lit a rocket loaded for the volley. With `list` its parts come from the store, built
 * in HAND and turned by the hand's `q`.
 */
export const drawLauncher = (
  out: Out,
  at: Vec3,
  ax: Axes,
  lod: number,
  k: number,
  c: Cycle = REST,
  ammo?: number,
  list?: Pieces,
  q: Quat = ID,
) => {
  /** A point of the gun in the hand's space (HAND) or the world's (`ax`), from its grip. */
  const on = (a: Axes, p: Vec3): Vec3 =>
    [0, 1, 2].map(i => k * (a[0][i] * p[0] + a[1][i] * p[1] - a[2][i] * p[2])) as Vec3;
  const spun = -SIXTH * c.turn;
  const part = (key: string, model: () => number[], p: Vec3, by = 0) => {
    if (list) {
      list.push({
        m: mesh(`rocket launcher ${key} ${lod}`, o =>
          place(o, model(), ORIGIN, HAND, [0, 0, 0], 1),
        ),
        // Turned about the drum's axis: the gun's forward, the model's -z.
        q: by ? mul(q, axis(HAND[2], -by)) : q,
        t: add(at, turn(q, on(HAND, p))),
        k,
        // Worn finely: the shader scuffs its paint, its chips small enough for a gun held close.
        w: 3,
      });
      return;
    }
    const [s, co] = [Math.sin(by), Math.cos(by)];
    const a = by
      ? [
          ax[0].map((v, i) => v * co + ax[1][i] * s) as Vec3,
          ax[1].map((v, i) => v * co - ax[0][i] * s) as Vec3,
          ax[2],
        ]
      : ax;
    place(out, model(), add(at, on(ax, p)), a, [0, 0, 0], k);
  };
  part('body', () => launcher(lod), ORIGIN);
  // At rest, and from afar, the drum and its rockets are one piece.
  const whole = !lod || c.still;
  part(whole ? 'drum full' : 'drum', () => (whole ? drumFull(lod) : drum(lod)), DRUM_AT, spun);
  if (lod) {
    if (!whole) {
      c.reach.forEach((f, i) => {
        if (f !== undefined) {
          const cut = cutOf(f);
          part(`rocket ${cut}`, () => rocket(lod, cut), rocketAt(i, c.turn, f));
        }
      });
    }
    for (const f of c.trough) {
      part('rocket 0', () => rocket(lod), rocketAt(0, 0, f));
    }
  }
  if (ammo !== undefined) {
    place(out, lights(c.reach.filter(f => f === REACH.loaded).length), at, ax, [0, 0, 0], k);
  }
};
