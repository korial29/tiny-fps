// The two commander seats of a tactics match (multiplayer lot 2, 2026-12-21): seat t commands team
// t. A human seat takes its orders from its page (or, next lots, from the room's messages); the AI
// commander (commander.ts) plays every 'ai' seat. Solo is the player's team's seat human, the
// other AI. Each side's bank, requisition and shop stay tactics.ts's arrays, by the same index.
// Types and pure helpers only, no DOM.
import type { Bot } from '../bot/index';
import type { Vec3 } from '../nav';
import type { Force } from './force';
import type { Formation } from './formation';

/** Who sits at a seat: a commander on a page, or the AI commander. */
export type SeatKind = 'human' | 'ai';

export interface Seat {
  kind: SeatKind;
  /** The commander's own body on the field (a human seat's player), undefined for none. */
  hero?: number;
  /** The bot of his squad that plays the hero while his commander looks through the tactics view. */
  bot?: Bot;
  /** The hero played by hand (Tab): his squad follows him. */
  possessed: boolean;
  /** The hero's downs this match, the tick of the last, and of the last takeover (takeover.ts). */
  downs: number;
  downAt: number;
  tookAt?: number;
}

/** What a seat is set up with (createTactics().seats()): a commander and his body, or the AI. */
export type SeatPlan =
  | {
      kind: 'human';
      /** His player's id in the room, undefined to command without a body on the field. */
      hero?: number;
      /** His requisition: DEFAULT_FORCE when unset. */
      force?: Force;
      /** The vehicles he requisitions beside it, by kind (vehicles/data.ts VEHICLE_KINDS): none when unset. */
      vehicles?: readonly number[];
    }
  | { kind: 'ai' };

/** An order a seat gives one of its squads (createTactics().order()), as a room may receive it. */
export type SeatOrder =
  /** Go to `at` (tactics.landing()'s spot), facing `facing` there when set. */
  | { kind: 'move'; at: Vec3; facing?: number }
  /** Go for enemy fighter `foe`: one this seat sees through the fog. */
  | { kind: 'attack'; foe: number }
  /** Hold (H), stop (S), take cover (C), fall back (X: orders.ts retreat()). */
  | { kind: 'hold' | 'stop' | 'cover' | 'retreat' }
  /** The formation `to`, or the next one (F). */
  | { kind: 'formation'; to?: Formation }
  /** Aggressive or not, or the other stance (V). */
  | { kind: 'stance'; aggressive?: boolean }
  /** Reinforce (R; `pad`: Shift with R, on a flank, A or C, this side holds: reinforce.ts landsAt()). */
  | { kind: 'buy'; pad?: boolean };

/** A seat as `plan` sets it up, its hero not yet down. */
export const seatOf = (plan: SeatPlan): Seat => ({
  kind: plan.kind,
  ...(plan.kind === 'human' && plan.hero !== undefined ? { hero: plan.hero } : {}),
  possessed: false,
  downs: 0,
  downAt: 0,
});
