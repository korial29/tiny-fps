// The landing's leader (assault/leader/) as moves, a side of the hull each: his whole crossing as he is drawn, on a level deck.
import { TICK_HZ } from '../../../shared/constants/core';
import { WHO } from '../../assault/leader/data';
import { leading, placed } from '../../assault/leader/pose';
import type { Own } from '../../assault/leader/hands';
import { hunterPose } from '../../hunter/animation';
import type { Vec3 } from '../../mesh';
import type { Leader } from '../../voice/leader/chief';
import type { Move } from './moves';

/** Where the deck's bow is in the yard. */
const AT: Vec3 = [0, 0, 40];
/** His own joints, where the Hunter's are. */
export const ownOf = (who: Leader): Own | undefined =>
  who === 'krigare' ? (s, q) => hunterPose(s.pos, s.rot, q.at, q.yaw) : undefined;

/** The tick his words start at here. */
const FROM = 90;
/** Two bursts, one on each side. */
const BURSTS = [
  { tick: 640, side: 1 },
  { tick: 1120, side: -1 },
] as const;

const crossing = (faction: Leader, lane: number, from: number, secs: number): Move => ({
  ...{ secs, at: AT, yaw: 0, speed: 0, keys: () => 0, once: true },
  pin: k => () => {
    const m = { faction, lane, t: from * TICK_HZ + k, from: FROM, bursts: BURSTS };
    return placed(
      leading(m, ownOf(faction)).pose,
      p => [AT[0] + p[0], p[1], AT[2] + p[2]],
      [0, 0, 0, 1],
    );
  },
});

/** `leader<faction>` on the starboard side, `...port` on the other, and what he does at the landing apart. */
export const LEADER_MOVES: Record<string, Move> = Object.fromEntries(
  (Object.keys(WHO) as Leader[]).flatMap((who): [string, Move][] => [
    [`leader${who}`, crossing(who, 1, 0, 12)],
    [`leader${who}port`, crossing(who, 0, 0, 12)],
    [`leader${who}lands`, crossing(who, 1, 12, 9)],
    [`leader${who}portlands`, crossing(who, 0, 12, 9)],
  ]),
);
