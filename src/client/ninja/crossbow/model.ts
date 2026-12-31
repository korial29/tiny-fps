// The ninja's repeating crossbow (the user, 2026-12-31, after a reference video): its pieces, in a
// long gun's frame, as the laser rifle's (gun/rifle.ts): the grip where LONG_HOLD expects it, -z
// ahead. A placeholder until the sculptor's model: the signatures are the contract.
import type { Lod } from '../../shape/cache';

/** The stock, the bow, the scope and the string, back at the lock when `cocked`, else at rest. */
export const crossbow = (_lod: Lod, _cocked: boolean): number[] => [];
/** The magazine, the reference's yellow battery, in the same frame: apart, so that a reload takes it out. */
export const crossbowMag = (_lod: Lod): number[] => [];
/** The bolt of energy, lying along -z, its tail at the origin: on the rail, and in flight. */
export const quarrel = (_lod: Lod): number[] => [];
/** Where the bolt's tail lies on the cocked string, and where it leaves the bow, in the crossbow's frame. */
export const NOCK: readonly [number, number, number] = [0, 0.06, 0.02];
export const MUZZLE: readonly [number, number, number] = [0, 0.06, -0.5];
