// A commander's order to one bot (the tactics page, demo/rts/, a proof of concept, 2026-12-19): the
// room hands it in the bot's Sight when its `orders` map holds one for the bot, and the bot's goal
// is the order's instead of the flags'. Inert when unset: no order, the bot plays as before. Pure,
// no DOM, no Node API.
import type { Vec3 } from '../nav';
import type { PlayerState } from '../types';
import { at, flat } from './geometry';
import type { Seen } from './types';

export interface Order {
  /** The spot it goes to and holds: its own place in its squad's formation. */
  to: Vec3;
  /** The enemy it goes for, wherever he is, while he is up. */
  foe?: number;
  /**
   * Aggressive: it chases the enemy it fights, up to CHASE metres from `to`, and comes back once he
   * is down or gone. Defensive (false): it never leaves `to` for a fight.
   */
  chase?: boolean;
  /** Defensive: it fights only while it stands within this many metres of `to`; beyond, it walks back. */
  leash?: number;
  /**
   * Ticks after which its way is planned afresh, off a leg (a squad catching up with a leader who
   * moves: the way to where he was goes stale). Absent: the bot's own replanning.
   */
  replan?: number;
}

/** Whether an ordered bot's way is older than its order's `replan` and may be planned afresh. */
export const stale = (o: Order | undefined, ticks: number, planned: number): boolean =>
  o?.replan !== undefined && ticks - planned > o.replan;

/** Metres from its spot an aggressive bot follows the enemy it fights. */
export const CHASE = 30;

/**
 * Where an ordered bot goes, and why (BotView's `why`, every one starting with 'order': ordered(),
 * the quickest way in plan()): its target, the enemy it fights, else its spot.
 */
export const orderGoal = (
  o: Order,
  others: readonly Seen[],
  fighting: number,
): { goal: Vec3; why: string } => {
  const up = (id: number | undefined) =>
    id === undefined || id < 0 ? undefined : others.find(q => q.id === id && !q.state.down);
  const target = up(o.foe);
  if (target) {
    return { goal: at(target.state), why: 'order attack' };
  }
  const foe = o.chase ? up(fighting) : undefined;
  if (foe && flat(foe.state.x, foe.state.z, o.to[0], o.to[2]) < CHASE) {
    return { goal: at(foe.state), why: 'order chase' };
  }
  return { goal: o.to, why: 'order' };
};

/** Whether a defensive bot stands too far from its spot to fight: it walks back first. */
export const leashed = (o: Order | undefined, p: PlayerState): boolean =>
  o?.leash !== undefined && flat(p.x, p.z, o.to[0], o.to[2]) > o.leash;

/** Whether a goal's `why` is a commander's order's: its way is the quickest, not a route to spread over. */
export const ordered = (why: string): boolean => why.startsWith('order');
