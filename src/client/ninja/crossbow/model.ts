// The ninja's repeating crossbow (the user, 2026-12-31, after a reference video of a compound crossbow
// that shoots bolts of energy): its pieces, in a long gun's frame, as the laser rifle's (gun/rifle.ts):
// the grip where LONG_HOLD expects it, -z ahead. Built once per level of detail (0 far, 1 near, 2 in hand).
import { once } from '../../shape/cache';
import type { Lod } from '../../shape/cache';
import { bolt } from './bolt';
import { body } from './body';
import { bow, string } from './bow';
import { BOLT_Y, MUZZLE_F, NOCK_F } from './data';
import { magazine } from './mag';
import { scope } from './scope';
import { PLACES } from './swap/data';

/** What `parts` append, built once under `key`. */
const built = (key: string, ...parts: ((out: number[]) => void)[]) =>
  once(key, () => {
    const out: number[] = [];
    parts.forEach(p => p(out));
    return out;
  });

/** The stock, the bow and the scope, without the string. */
export const unstrung = (lod: Lod): number[] =>
  built(
    `crossbow ${lod}`,
    o => body(o, lod),
    o => scope(o, lod),
    o => bow(o, lod),
  );
/** The string alone, `back` of the way to the lock (0 at rest, a little under past it), at the nearest place it is built for. */
export const strung = (back: number): number[] => {
  const [n, past] = PLACES;
  const k = Math.min(Math.max(Math.round(back * n), -past), n + 1);
  return built(`crossbow string ${k}`, o => string(o, k / n));
};
/** Both, the string back at the lock when `cocked`, else at rest. */
export const crossbow = (lod: Lod, cocked: boolean): number[] => [
  ...unstrung(lod),
  ...strung(+cocked),
];
/** The magazine, long and curved, in the reference's battery's yellow and blue, in the same frame: apart, so that a reload takes it out. */
export const crossbowMag = (lod: Lod): number[] =>
  built(`crossbow mag ${lod}`, o => magazine(o, lod));
/** The bolt of energy, lying along -z, its tail at the origin: on the rail, and in flight. */
export const quarrel = (lod: Lod): number[] => built(`quarrel ${lod}`, o => bolt(o, lod));
/** Where the bolt's tail lies on the cocked string, and where it leaves the bow, in the crossbow's frame. */
export const NOCK: readonly [number, number, number] = [0, BOLT_Y, -NOCK_F];
export const MUZZLE: readonly [number, number, number] = [0, BOLT_Y, -MUZZLE_F];
