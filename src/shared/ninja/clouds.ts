// The ninja's smoke clouds on the host (the user, 2026-12-04: the bots are blinded by them too). The
// clients draw them (client/ninja/smoke.ts); the host keeps where they are for the bots' sight
// alone: no blast, cut or shot is stopped by smoke, so none of this is in world.ts's hidden(). No
// DOM, no Node API.
import { TICK_HZ } from '../constants/core';
import { hidden } from '../world';
import type { World } from '../world';
import { SMOKE_R, SMOKE_TICKS } from './constants';

type Vec3 = [number, number, number];

/** A smoke bomb's cloud: where it burst, and the ticks it has left of SMOKE_TICKS. */
export interface Cloud {
  x: number;
  y: number;
  z: number;
  left: number;
}

/**
 * What a player cannot see through of a cloud as drawn (under a fifth of the light gets by): `r`
 * metres round its middle, reached in `swell` ticks, until its last `clear` ticks.
 */
export const VEIL = { r: 0.8 * SMOKE_R, swell: TICK_HZ, clear: TICK_HZ } as const;

/** The radius the cloud `c` hides now, m. */
const veilOf = (c: Cloud): number =>
  c.left <= VEIL.clear ? 0 : VEIL.r * Math.min(1, (SMOKE_TICKS - c.left) / VEIL.swell);

/** The clouds a tick later, the spent ones gone. */
export const fade = (clouds: readonly Cloud[]): Cloud[] =>
  clouds.map(c => ({ ...c, left: c.left - 1 })).filter(c => c.left > 0);

/** Whether the line from `a` to `b` goes through smoke, its ends included. */
const veiled = (clouds: readonly Cloud[], a: Vec3, b: Vec3): boolean =>
  clouds.some(c => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const o = [c.x - a[0], c.y - a[1], c.z - a[2]];
    const along = d[0] * o[0] + d[1] * o[1] + d[2] * o[2];
    const t = Math.max(0, Math.min(1, along / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
    const off = (o[0] - d[0] * t) ** 2 + (o[1] - d[1] * t) ** 2 + (o[2] - d[2] * t) ** 2;
    return off < veilOf(c) ** 2;
  });

/**
 * Whether a bot at `a` cannot see the point `b`: smoke or a brush of the map is between them. With `sight`, a
 * closed window (Brush.pane) is not one; without, it is, for the bots who look for a foe to shoot.
 */
export const unseen = (
  s: { world: World; clouds?: readonly Cloud[] },
  a: Vec3,
  b: Vec3,
  sight = false,
): boolean => veiled(s.clouds ?? [], a, b) || hidden(s.world, a, b, sight);
