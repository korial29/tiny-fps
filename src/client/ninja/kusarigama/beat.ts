// The kusarigama's beats (the user, 2026-12-03), for his own view and for the others': how far the
// hands are into the whirl of the wind-up, the throw and the pull. The wind-up runs on the throws'
// clock (ninja/wind.ts); what the chain does after it left is seen on the chain itself (Tracer.chain()).
import { TICK_HZ } from '../../../shared/constants/core';
import { HOOKED, HOOK_BACK, HOOK_FAST, REAP } from '../../../shared/ninja/constants';
import { reaping } from '../../../shared/ninja/hook';
import { ease, span } from '../../gun/reload';
import { TAU } from '../../../shared/physics';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { Orb } from '../../beams';
import { stowed } from '../../body/motion';
import { arrived, far } from '../hooked';
import { THROWN, throwHand } from '../wind';
import type { Wind } from '../clock';
import {
  CUT,
  DROP,
  LATE,
  LEAD,
  LET_DOWN,
  NEAR,
  RAISE,
  RISE,
  TURNS,
  TURN_POWER,
  WAIT,
  WHIP,
  FOLLOW_RAISE,
  FOLLOW_REAP,
  FOLLOW_TAKE,
  FOLLOW_HANG,
  FOLLOW_OUT,
  FOLLOW_PULL,
} from './data';

/** A player's chain as drawn: its flight's power (0 in hand), and how far it is out and pulling, eased. */
export interface Reel {
  /** How far both arms of another's runner are on it, eased. */
  take: number;
  power: number;
  out: number;
  pull: number;
  /** How far he hangs by it against a wall, eased. */
  hang: number;
  /** Seconds since it came back to the hand. */
  home: number;
  /** How far the sickle is raised for a foe about to arrive, eased, and the seconds since it struck him. */
  raise: number;
  cut: number;
  /** How far the sickle is out of the hand, whirling, eased, and the seconds since its sweep's start. */
  reap: number;
  sweep: number;
  /** How much of the way out to its turn the map leaves the sickle at each tick of a sweep, and the last tick looked at (whirl.ts). */
  room: Float32Array;
  ahead: number;
}

export const newReel = (): Reel => ({
  take: 0,
  power: 0,
  out: 0,
  pull: 0,
  hang: 0,
  home: Infinity,
  raise: 0,
  cut: Infinity,
  reap: 0,
  sweep: 0,
  room: new Float32Array(REAP.ticks).fill(1),
  ahead: -1,
});

/** The flight of a chain as drawn (Tracer.chain()). */
export type Chain = Pick<Orb, 'power' | 'p' | 'hand' | 'late'>;

/** Moves `r` on by `dt` seconds with the chain `c` out, if any, its ninja `p`. */
export const reelOn = (r: Reel, c: Chain | undefined, dt: number, p: PlayerState) => {
  const power = c?.power ?? 0;
  const arriving = power === HOOKED && far(c!.p, c!.hand) < RAISE;
  // The host strikes a foe it lets go of within reach: the chain turns empty there.
  const struck = r.power === HOOKED && power === HOOK_BACK && (c!.late || arrived(c!.p, c!.hand));
  r.cut = struck ? 0 : r.cut + dt;
  r.raise += (+arriving - r.raise) * (1 - Math.exp(-dt * FOLLOW_RAISE));
  // Within the tick the sweep is at, then free.
  const n = reaping(p);
  r.sweep = n ? Math.min(Math.max(r.sweep + dt, (n - 1) / TICK_HZ), n / TICK_HZ) : r.sweep + dt;
  r.reap += (+!!n - r.reap) * (1 - Math.exp(-dt * (n ? FOLLOW_REAP[0] : FOLLOW_REAP[1])));
  r.home = power ? 0 : r.home + dt;
  r.power = power;
  r.take +=
    (+(throwHand(p) == THROWN.HOOK && !stowed(p)) - r.take) * (1 - Math.exp(-dt * FOLLOW_TAKE));
  // Before he is there: an arm held out went into the wall, and its chain with it.
  const near = p.mode === MODE.TOW && power === HOOK_FAST && far(c!.p, c!.hand) < NEAR;
  r.hang += (+(near || p.mode === MODE.DANGLE) - r.hang) * (1 - Math.exp(-dt * FOLLOW_HANG));
  r.out += (+!!power - r.out) * (1 - Math.exp(-dt * (power ? FOLLOW_OUT[0] : FOLLOW_OUT[1])));
  r.pull +=
    (+(power === HOOKED || power === HOOK_FAST) - r.pull) * (1 - Math.exp(-dt * FOLLOW_PULL));
};

export interface Beat {
  /** Each 0 to 1: the whirl, the arm whipped forward after the weight, both hands hauling. */
  whirl: number;
  cast: number;
  haul: number;
  /** Hauling, how far they are drawn in to him, a wall at his chest. */
  hang: number;
  /** How far the right arm is into the sickle's strike on a foe pulled in, and how far the blade is through it, 0 to 1. */
  cut: number;
  sweep: number;
  /** How far the right hand is into the reaping, the sickle out of it at the end of the chain. */
  reap: number;
  /** Its turn about him, radians. */
  round: number;
  /** The weight's turn about the left fist, radians from straight down, forward over the top. */
  spin: number;
  /** Whether the weight is in hand, and how far it has been let down from it, 0 to 1. */
  held: boolean;
  down: number;
}

/** The beat of a wind-up `w` and a chain `r`. */
export const beatOf = (w: Wind, r: Reel): Beat => {
  const mine = w.kind == THROWN.HOOK;
  const dropped = mine && w.t == Infinity && w.after < DROP;
  const t = mine ? (dropped ? w.drop : w.t) : Infinity;
  const rel = w.release;
  const fade = dropped ? 1 - ease(w.after / DROP) : 1;
  // One and a half turns, faster and faster: from hanging to over the top as it leaves.
  const u = Math.min(1, t / (rel || 1));
  // Until the arm is wholly in the throw: dropped sooner, it fell toward its rest on the way.
  const turning = t < rel + WHIP;
  const whirl = turning ? ease(span(t, 0, RISE)) * fade : 0;
  const thrown = t < Infinity && t >= rel - LEAD && !dropped;
  const wait = thrown ? ease(span(t, rel - LEAD, rel + WHIP)) : 0;
  const late = 1 - ease(span(t, rel + WAIT + LATE[0], rel + WAIT + LATE[1]));
  return {
    whirl,
    cast: Math.max(wait * late, r.out),
    haul: r.pull,
    hang: r.hang,
    cut: Math.max(
      r.raise,
      ease(span(r.cut, 0, CUT.up)) * (1 - ease(span(r.cut, CUT.hold, CUT.rest))),
    ),
    sweep: r.cut < CUT.rest ? ease(span(r.cut, 0, CUT.end)) : 0,
    reap: r.reap,
    round: (r.sweep * TICK_HZ * TAU) / REAP.turn,
    spin: turning ? TURNS * TAU * u ** TURN_POWER * fade : 0,
    held: !r.power && !(t >= rel && t < rel + WAIT),
    down: ease(span(r.home, 0, LET_DOWN)),
  };
};
