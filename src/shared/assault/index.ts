// The landing (mode 'assault', docs/ASSAULT.md, the user, 2026-12-19): one team lands from the sea
// in barge waves, takes a bunker by holding its zone, then holds the summit; two rounds, the sides
// swapped. The cheap part the client reads too: the zones' test and the barges' carry, a function
// of the round's clock alone, so that the host and the client place a carried body alike with no
// barge on the wire.
import { MAX_PITCH, TICK_HZ } from '../constants/core';
import { modeOf } from '../mode';
import { norm } from '../physics/maths';
import { KEY, MODE } from '../types';
import type { Input, PlayerState, Rules } from '../types';
import { HOLD_BELOW, HOLD_H, RUN, SLOTS, WAVE } from './data';
import type { AssaultDef, BargeLane, HoldZone } from './types';

export const isAssault = (rules: Pick<Rules, 'mode'>): boolean => modeOf(rules.mode) === 'assault';

/** Ticks between two waves, and of a barge's run. */
export const WAVE_TICKS = WAVE * TICK_HZ;
export const RUN_TICKS = RUN * TICK_HZ;

/** A body's feet inside zone `z`: within its radius sideways, at most HOLD_H over its foot, HOLD_BELOW under. */
export const inHold = (z: HoldZone, p: Pick<PlayerState, 'x' | 'y' | 'z'>): boolean =>
  Math.hypot(p.x - z.at[0], p.z - z.at[2]) <= z.r &&
  p.y >= z.at[1] - HOLD_BELOW &&
  p.y <= z.at[1] + HOLD_H;

/** The ticks into the current wave at the round's tick `t`: 0 is a wave setting out. */
export const phaseOf = (t: number): number => t % WAVE_TICKS;

/**
 * The feet of a runner in `slot` of the barge on `lane`, `ticks` into its run (RUN_TICKS and on:
 * grounded), and its speed: the bow from BargeLane.from to .to in a straight line at an even pace,
 * the slot SLOTS[slot] in the barge's frame. Float32, as a PlayerState holds it.
 */
export const bargeSpot = (
  lane: BargeLane,
  slot: number,
  ticks: number,
): { x: number; y: number; z: number; vx: number; vy: number; vz: number } => {
  const [from, to] = [lane.from, lane.to];
  const u = Math.min(ticks, RUN_TICKS) / RUN_TICKS;
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const d = Math.hypot(dx, dz) || 1;
  const [hx, hz] = [dx / d, dz / d];
  const [across, back] = SLOTS[slot];
  const moving = ticks < RUN_TICKS ? 1 / RUN : 0;
  return {
    // The right of the heading (hx, hz) is (-hz, hx): yaw zero faces -z, its right is +x.
    x: Math.fround(from[0] + dx * u - hz * across - hx * back),
    y: Math.fround(from[1] + dy * u),
    z: Math.fround(from[2] + dz * u + hx * across - hz * back),
    vx: Math.fround(dx * moving),
    vy: Math.fround(dy * moving),
    vz: Math.fround(dz * moving),
  };
};

/**
 * The barge and slot a body rides at the round's tick `t`, from where it stands alone: a living body
 * exactly on a slot of a barge still running (float32, as the host put it there and the snapshot
 * carries it). Undefined: on his own feet. The client's way to know it is carried, with no wire.
 */
export const aboardAt = (
  def: AssaultDef,
  p: Pick<PlayerState, 'x' | 'y' | 'z' | 'down'>,
  t: number,
): [lane: number, slot: number] | undefined => {
  const ticks = phaseOf(t);
  if (p.down || t < 0 || ticks >= RUN_TICKS) {
    return undefined;
  }
  for (let k = 0; k < def.barges.length; k++) {
    for (let s = 0; s < SLOTS.length; s++) {
      const at = bargeSpot(def.barges[k], s, ticks);
      if (at.x === p.x && at.y === p.y && at.z === p.z) {
        return [k, s];
      }
    }
  }
  return undefined;
};

/**
 * A carried body's step, the same on the host and the client: the look from input `i` (as move()
 * takes it), every other key ignored, the body standing on its slot `ticks` into the run; with no
 * input, the host's tick moving it with the barge. At the
 * grounding (RUN_TICKS) it stands at the slot with no speed: the ramp is down, the next step is his.
 */
export const carry = (
  p: PlayerState,
  i: Pick<Input, 'yaw' | 'pitch' | 'keys'> | undefined,
  lane: BargeLane,
  slot: number,
  ticks: number,
): void => {
  if (i) {
    p.yaw = norm(i.yaw);
    p.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, i.pitch));
    p.held = i.keys & (KEY.JUMP | KEY.DASH | KEY.USE);
    [p.ev, p.fall] = [0, 0];
  }
  Object.assign(p, bargeSpot(lane, slot, ticks), { mode: MODE.GROUND });
};
