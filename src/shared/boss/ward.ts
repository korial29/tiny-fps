// The Dictator's shell keeps every body out (docs/BOSS.md "SHELL"; the user, 2026-12-25: "a stone
// construction that assembles round him and protects him"). Run after a player's step by the host
// and by his client's prediction, from the wire's own values: the same float32 on both sides.
import { PLAYER_R } from '../constants/core';
import { f32, len } from '../physics/maths';
import type { PlayerState } from '../types';
import { RISE_SHOCK, SHELL_R, WARD_OUT } from './acts';
import { ACT, PHASE } from './data';

/** How near the shell's axis a body's middle comes. */
export const WARD_R = SHELL_R + PLAYER_R;

/** The ticks left of his RISE from which the shell is shut: with its shock, but on a step of the wire's clock (4 ticks, rounded up). */
const SHUT = RISE_SHOCK - (RISE_SHOCK % 4);

/** Whether the shell is shut round him: from the end of its assembly till his bar is empty, however few its stones. */
export const warded = (b: { phase: number; act: number; t: number }): boolean =>
  b.phase === PHASE.SHELL &&
  (b.act === ACT.ORBS || b.act === ACT.GATHER || (b.act === ACT.RISE && b.t <= SHUT));

/**
 * Puts `p` out of the shell whose axis is at `o`, after a step begun at (x, z): never farther in than
 * WARD_R, or, for one caught inside, than WARD_OUT out from where he was, so that he is pushed
 * out and not thrown. At any height, so that its top holds nobody. His speed inward goes.
 */
export const ward = (
  p: PlayerState,
  o: readonly [number, number, number, ...number[]],
  x: number,
  z: number,
): void => {
  const r = Math.min(WARD_R, len(x - o[0], z - o[2]) + WARD_OUT);
  const [dx, dz] = [p.x - o[0], p.z - o[2]];
  const d = len(dx, dz);
  if (p.down || d >= r) {
    return;
  }
  // On the axis itself any way will do.
  const [nx, nz] = d > 1e-6 ? [dx / d, dz / d] : [1, 0];
  [p.x, p.z] = [f32(o[0] + nx * r), f32(o[2] + nz * r)];
  const v = p.vx * nx + p.vz * nz;
  if (v < 0) {
    [p.vx, p.vz] = [f32(p.vx - v * nx), f32(p.vz - v * nz)];
  }
};
