// When who is down in the landing comes back (docs/ASSAULT.md): a defender after his rest, an
// attacker with the first barge that has a slot for him. The room goes by these rules
// (room/assault.ts, room/barges.ts) and the client counts down by them (client/play/back.ts).
import { TICK_HZ } from '../constants/core';
import type { AssaultState, PlayerState } from '../types';
import { RUN_TICKS, WAVE_TICKS, roundTicks, roundsOf } from '.';
import { aboardAt } from './barge';
import { DEFEND_DOWN, DEFEND_LATE, SLOTS } from './data';
import { offAfter, runOf } from './lanes';
import type { LaneState } from './lanes';
import type { AssaultDef } from './types';

/** The count of one the landing cannot tell yet: a barge someone still holds decides it. */
export const UNSURE = NaN;

/** Ticks a defender lies in all who falls with the summit locked or not: it does not change as he lies. */
export const restTicks = (locked: boolean): number =>
  (locked ? DEFEND_DOWN : DEFEND_LATE) * TICK_HZ;

/** Whether barges set out at the round's tick `t` if a lane is free: a wave's tick, or one still owed (Assault.owed). */
export const sailsAt = (t: number, owed: boolean): boolean => owed || t % WAVE_TICKS === 0;

/** Whether the lane's last barge has backed off at `t`: the next may set out. */
export const freeAt = (l: LaneState, t: number): boolean => l.off > 0 && t >= l.off;

/**
 * When lane `k`'s barge backs off, or Infinity while no one can tell: a living attacker rides it in,
 * or holds it aground, and it waits for him (Assault.crews).
 */
const offOf = (
  def: AssaultDef,
  a: AssaultState,
  k: number,
  players: readonly PlayerState[],
  attacks: (id: number) => boolean,
): number => {
  const l = a.lanes[k];
  if (l.off) {
    return l.off;
  }
  if ((runOf(l, a.t) ?? RUN_TICKS) >= RUN_TICKS) {
    return Infinity;
  }
  for (const p of players) {
    if (!p.down && attacks(p.id) && aboardAt(def, a.lanes, p, a.t)?.k === k) {
      return Infinity;
    }
  }
  return offAfter(l.start, l.start + RUN_TICKS);
};

/**
 * The tick the attacker down `id` boards, later than `a.t`: at the next sailing with a slot left by
 * the dead of lower ids, who board first. UNSURE when a barge someone holds may change it.
 */
const boardsAt = (
  def: AssaultDef,
  a: AssaultState,
  id: number,
  players: readonly PlayerState[],
  attacks: (id: number) => boolean,
): number => {
  let before = 0;
  for (const p of players) {
    before += p.down && p.id < id && attacks(p.id) ? 1 : 0;
  }
  let at = a.owed ? a.t + 1 : (Math.floor(a.t / WAVE_TICKS) + 1) * WAVE_TICKS;
  /** The lanes free by then have sailed already, full. */
  let past = -1;
  for (;;) {
    let soon = Infinity;
    /** The soonest a held one may back off: LINGER after its last rider is off. */
    let held = Infinity;
    for (let k = 0; k < a.lanes.length; k++) {
      const off = offOf(def, a, k, players, attacks);
      if (off === Infinity) {
        const { start } = a.lanes[k];
        held = Math.min(held, offAfter(start, Math.max(a.t + 1, start + RUN_TICKS)));
      }
      soon = off > past ? Math.min(soon, off) : soon;
    }
    const go = Math.max(at, soon);
    // A wave that waits for a lane takes the first freed: it may be a held one.
    if (soon === Infinity || (soon > at && held < soon)) {
      return UNSURE;
    }
    let slots = 0;
    for (let k = 0; k < a.lanes.length; k++) {
      const off = offOf(def, a, k, players, attacks);
      slots += off > past && off <= go ? SLOTS.length : 0;
    }
    if (before < slots) {
      return go;
    }
    if (held < Infinity) {
      return UNSURE;
    }
    // Short of a slot, he is owed the next lane freed.
    before -= slots;
    [past, at] = [go, go + 1];
  }
};

/**
 * Ticks until `id`, down since the round's tick `fell` with the summit then `locked` or not, comes
 * back: at the round's end at the latest, when the sides swap. UNSURE when a barge held by someone
 * decides it, Infinity when the match ends first.
 */
export const backIn = (
  def: AssaultDef,
  a: AssaultState,
  id: number,
  fell: number,
  locked: boolean,
  players: readonly PlayerState[],
  attacks: (id: number) => boolean,
): number => {
  const end = roundTicks(a.only);
  const at = attacks(id) ? boardsAt(def, a, id, players, attacks) : fell + restTicks(locked);
  return at >= end ? (a.round < roundsOf(a.only) ? end - a.t : Infinity) : at - a.t;
};
