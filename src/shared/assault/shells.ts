// Shell fire on the beach (issue #964, docs/ASSAULT.md "Shell fire"): where and when each shell of a
// round falls, drawn from the match's seed so that a run replays, and what its blast takes and how
// hard it throws by the distance. No room here: room/shells.ts fires them.
import { TICK_HZ } from '../constants/core';
import { hash } from '../maths/hash';
import {
  ROUNDS,
  SHELL_CLEAR,
  SHELL_CORE,
  SHELL_GAP,
  SHELL_HP,
  SHELL_R,
  SHELL_TRIES,
  SHELL_WARN,
} from './data';
import type { AssaultDef } from './types';

/** Ticks a shell is announced before it hits. */
export const WARN_TICKS = Math.round(SHELL_WARN * TICK_HZ);

/** A shell drawn: its spot on the ground (centimetres, as the wire carries it) and the round's tick it hits. */
export interface Shell {
  x: number;
  y: number;
  z: number;
  hit: number;
}

/** The spots a shell keeps SHELL_CLEAR off, [x, z]: each barge lane's grounding point and every spawn. */
export const keepOut = (
  def: AssaultDef,
  spawns: readonly (readonly [number, number, number, ...number[]])[],
): [number, number][] => [
  ...def.barges.map(({ to }): [number, number] => [to[0], to[2]]),
  ...def.rear.map(([x, , z]): [number, number] => [x, z]),
  ...spawns.map(([x, , z]): [number, number] => [x, z]),
];

/** A metre count to the centimetre, as the wire carries a spot. */
export const cm = (v: number): number => Math.round(v * 100) / 100;

/**
 * The `k`-th shell of a round after the hit at the round's tick `after` (0 for the first): its gap
 * of SHELL_GAP seconds and its spot in AssaultDef.shells, SHELL_CLEAR off `keep`, from `seed`, the
 * match `game` (Assault.game) and the `round`. Its y is the room's (the ground under it). `spot`
 * false when SHELL_TRIES spots all fall too near: that shell is skipped, its time passes.
 */
export const drawShell = (
  def: AssaultDef,
  keep: readonly [number, number][],
  seed: number,
  game: number,
  round: number,
  k: number,
  after: number,
): { x: number; z: number; hit: number; spot: boolean } => {
  const at = (game * ROUNDS + round) * 4096 + k;
  const [lo, hi] = SHELL_GAP;
  const hit = after + Math.round((lo + (hi - lo) * hash(at, 0, seed)) * TICK_HZ);
  const [x0, z0, x1, z1] = def.shells;
  for (let i = 0; i < SHELL_TRIES; i++) {
    const x = cm(x0 + (x1 - x0) * hash(at, 1 + 2 * i, seed));
    const z = cm(z0 + (z1 - z0) * hash(at, 2 + 2 * i, seed));
    if (keep.every(([px, pz]) => Math.hypot(x - px, z - pz) >= SHELL_CLEAR)) {
      return { x, z, hit, spot: true };
    }
  }
  return { x: 0, z: 0, hit, spot: false };
};

/** The share of the blast at `d` metres from its burst: 1 within SHELL_CORE, falling in a line to 0 at SHELL_R. */
export const shellShare = (d: number): number =>
  Math.max(0, Math.min(1, (SHELL_R - d) / (SHELL_R - SHELL_CORE)));

/** The health a shell takes at `d` metres from its burst: SHELL_HP by shellShare(), rounded up. */
export const shellHp = (d: number): number => Math.ceil(SHELL_HP * shellShare(d));
