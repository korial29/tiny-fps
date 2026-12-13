// The crawler on a zombie's head, kept on the GPU (docs/PERFORMANCE.md): its breathing is the only
// thing that moves in the head's frame, so each step of a breath is built once, at the origin, and a
// frame only says where the head is. Built anew each frame it cost a zombie 1 ms (2026-12-13).
import { ROLE } from '../../../shared/kit';
import { ID, ORIGIN, mesh } from '../../render/store';
import type { Draw, Mesh } from '../../render/store';
import type { Vec3 } from '../../mesh';
import type { Quat } from '../../rig';
import { BARE_FIT, HELMET_FIT, HUNTER_FIT, RIDE_BEAT, RIDE_STEPS } from './data';
import type { Fit } from './data';
import { grip } from './grip';

const FITS = [BARE_FIT, HELMET_FIT, HUNTER_FIT];

/** The shape of the head of a `role` with what is worn on it, on a map with `helmets` or not. */
export const fitOf = (role: number | undefined, helmets: boolean): Fit =>
  role === ROLE.HUNTER
    ? HUNTER_FIT
    : helmets && role !== ROLE.NINJA && role !== ROLE.XENO
      ? HELMET_FIT
      : BARE_FIT;

/** The rider at `lod` on a head of the shape `fit`, at the step `i` of its breath. */
const breath = (lod: number, fit: Fit, i: number): Mesh =>
  mesh(`rider ${lod} ${FITS.indexOf(fit)} ${i}`, o =>
    grip(
      o,
      lod,
      { eye: ORIGIN, yaw: 0, pitch: 0, joint: [ORIGIN, ID], fit },
      1,
      i / RIDE_STEPS[lod] / RIDE_BEAT,
      true,
    ),
  );

/** The rider at `lod` breathing at `now` seconds, on the head joint at `t` turned by `q`. */
export const rider = (lod: number, t: Vec3, q: Quat, fit: Fit, now: number): Draw => {
  const n = RIDE_STEPS[lod];
  return { m: breath(lod, fit, Math.round(((now * RIDE_BEAT) % 1) * n) % n), q, t, k: 1 };
};

/** Builds every step of its breath on a head of the shape `fit`, at load (survival/warm.ts). */
export const warmRider = (fit: Fit): void =>
  RIDE_STEPS.forEach((n, lod) => {
    for (let i = 0; i < n; i++) {
      breath(lod, fit, i);
    }
  });
