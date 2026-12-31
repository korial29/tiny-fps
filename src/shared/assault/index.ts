// The landing (mode 'assault', docs/ASSAULT.md, the user, 2026-12-19): one team lands from the sea
// in barge waves, takes a bunker by holding its zone, then holds the summit; two rounds, the sides
// swapped. The cheap part the client reads too: the zones' test and where a barge is, so many
// ticks into its run. When each lane's barge sets out and backs off is lanes.ts, what it does to the
// bodies barge.ts.
import { TICK_HZ } from '../constants/core';
import { modeOf } from '../mode';
import { MODE } from '../types';
import type { PlayerState, Rules } from '../types';
import { HOLD_BELOW, HOLD_H, LEAD, ONLY_ROUND, ROUND, ROUNDS, RUN, SLOTS, WAVE } from './data';
import type { BargeLane, HoldZone } from './types';

export const isAssault = (rules: Pick<Rules, 'mode'>): boolean => modeOf(rules.mode) === 'assault';

/** Ticks between two waves, and of a barge's run. */
export const WAVE_TICKS = WAVE * TICK_HZ;
export const RUN_TICKS = RUN * TICK_HZ;
/** The round's tick its first barges start that run at, on their way in since its tick 0 (LEAD): negative ticks into it until then. */
export const LEAD_TICKS = LEAD * TICK_HZ;

/** A body's feet inside zone `z`: within its radius sideways, at most HOLD_H over its foot, HOLD_BELOW under. */
export const inHold = (z: HoldZone, p: Pick<PlayerState, 'x' | 'y' | 'z'>): boolean =>
  Math.hypot(p.x - z.at[0], p.z - z.at[2]) <= z.r &&
  p.y >= z.at[1] - HOLD_BELOW &&
  p.y <= z.at[1] + HOLD_H;

/** The ticks into the current wave at the round's tick `t`: 0 is a wave setting out. */
export const phaseOf = (t: number): number => t % WAVE_TICKS;

/**
 * The grid (metres, m/s) a rider's place and speed are kept on along the lane, in his barge's frame:
 * coarse next to a float32's step anywhere on a map, so that the frame's place comes back exactly
 * from the world's float32 of a snapshot, and fine next to anything seen.
 */
const GRID = 4096;
export const grid = (v: number): number => Math.round(v * GRID) / GRID;

/** How far the barge on `lane` is from its grounding `ticks` into its run, on x and z: nothing once grounded. */
export const bargeOff = ({ from, to }: BargeLane, ticks: number): [x: number, z: number] => {
  const u = Math.min(ticks, RUN_TICKS) / RUN_TICKS - 1;
  return u < 0 ? [(to[0] - from[0]) * u, (to[2] - from[2]) * u] : [0, 0];
};

/** The barge's velocity on x and z, `ticks` into its run. */
export const bargeSpeed = ({ from, to }: BargeLane, ticks: number): [x: number, z: number] =>
  ticks < RUN_TICKS ? [(to[0] - from[0]) / RUN, (to[2] - from[2]) / RUN] : [0, 0];

/**
 * The feet of a runner in `slot` of the barge on `lane`, `ticks` into its run (RUN_TICKS and on:
 * grounded), and its speed: the bow from BargeLane.from to .to, level, in a straight line at an even
 * pace, the slot SLOTS[slot] in the barge's frame. Float32, as a PlayerState holds it.
 */
export const bargeSpot = (
  lane: BargeLane,
  slot: number,
  ticks: number,
): { x: number; y: number; z: number; vx: number; vy: number; vz: number } => {
  const { from, to } = lane;
  const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
  const d = Math.hypot(dx, dz) || 1;
  const [hx, hz] = [dx / d, dz / d];
  const [across, back] = SLOTS[slot];
  const [ox, oz] = bargeOff(lane, ticks);
  const [vx, vz] = bargeSpeed(lane, ticks);
  return {
    // The right of the heading (hx, hz) is (-hz, hx): yaw zero faces -z, its right is +x.
    x: Math.fround(grid(to[0] - hz * across - hx * back) + ox),
    y: Math.fround(to[1]),
    z: Math.fround(grid(to[2] + hx * across - hz * back) + oz),
    vx: Math.fround(vx),
    vy: 0,
    vz: Math.fround(vz),
  };
};

/** Puts `p` standing in `slot` of the barge on `lane`, `ticks` into its run. */
export const stand = (p: PlayerState, lane: BargeLane, slot: number, ticks: number): void => {
  Object.assign(p, bargeSpot(lane, slot, ticks), { mode: MODE.GROUND });
};

/** The ticks a round lasts at most: the only one of its match (Rules.landOnce), or one of ROUNDS. */
export const roundTicks = (only?: boolean): number =>
  (LEAD + (only ? ONLY_ROUND : ROUND)) * TICK_HZ;

/** The rounds of a match, as roundTicks()'s. */
export const roundsOf = (only?: boolean): number => (only ? 1 : ROUNDS);
