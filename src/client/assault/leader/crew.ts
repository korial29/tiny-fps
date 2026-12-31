// Who sees the leader and hears him (docs/ASSAULT.md "The leader's words"): the own player, on the round's first crossing alone. Once a
// round he starts to speak for whoever was aboard from the start; leaving the barge or dying cuts him short. No DOM, no drawing.
import type { AssaultDef } from '../../../shared/assault/types';
import { LEAD_TICKS, RUN_TICKS, bargeOff } from '../../../shared/assault';
import { aboardAt } from '../../../shared/assault/barge';
import { usualLanes } from '../../../shared/assault/lanes';
import type { LaneState } from '../../../shared/assault/lanes';
import { TICK_HZ } from '../../../shared/constants/core';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import type { Chief } from '../../voice/leader/chief';
import { JOINED, MOUTH, PLACE, SPEAKS } from './data';
import type { LeaderScene } from './draw';
import type { Burst } from './pose';
import { sideOf } from './pose';

export interface Crew {
  /**
   * The frame's leader: the round's tick `t` the barges are drawn at, the lanes' times, the own player and his eye, his side's leader
   * and its colour. None when he did not cross with him.
   */
  frame(
    t: number | undefined,
    lanes: readonly LaneState[] | undefined,
    me: PlayerState | undefined,
    chief: Chief | undefined,
    color: number[],
    eye: Vec3,
  ): LeaderScene | undefined;
  /** A shell in the water by the hull, which he ducks from: for the approach's bursts (assault/approach/), not told yet. */
  burst(b: Burst): void;
  /** The match left: no word more. */
  stop(): void;
}

/** A clock back by more than this is another round, ticks: less is the prediction's own. */
const BACK = 120;

/** Where the bow of the barge on lane `k` is, `ticks` into its run. */
const bowOf = (def: AssaultDef, k: number, ticks: number): [number, number] => {
  const lane = def.barges[k];
  const [x, z] = bargeOff(lane, ticks);
  return [lane.to[0] + x, lane.to[2] + z];
};

export const createCrew = (def: AssaultDef): Crew => {
  let last = -Infinity;
  let lane: number | undefined;
  let from: number | undefined;
  let cut: number | undefined;
  let hush: (() => void) | undefined;
  /** Aboard from the start: he is spoken to. */
  let heard = false;
  let bursts: Burst[] = [];
  const quiet = (t: number) => {
    if (from !== undefined && cut === undefined) {
      cut = t;
      hush?.();
      hush = undefined;
    }
  };
  const reset = () => {
    hush?.();
    [lane, from, cut, hush, heard, bursts] = [
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      [],
    ];
  };
  return {
    frame(t, lanes, me, chief, color, eye) {
      if (t === undefined || t < last - BACK) {
        reset();
      }
      last = t ?? -Infinity;
      if (t === undefined || t < 0) {
        return undefined;
      }
      const times = lanes ?? usualLanes(def.barges.length, t);
      const on = me && aboardAt(def, times, me, t);
      const first = on && times[on.k].start === LEAD_TICKS;
      if (first && chief && lane === undefined) {
        lane = on.k;
        heard = t <= JOINED;
      }
      if (lane === undefined || !chief) {
        quiet(t);
        return undefined;
      }
      if (from === undefined) {
        const late = SPEAKS.by - chief.secs * TICK_HZ;
        if (heard && first && on.k === lane && t >= SPEAKS.from) {
          const { from: a, to } = def.barges[lane];
          // His mouth, on the hull as it runs.
          const [hx, hz] = [Math.sign(to[0] - a[0]), Math.sign(to[2] - a[2])];
          const [bx, bz] = bowOf(def, lane, on.ticks);
          const x = sideOf(lane) * PLACE.across;
          const mouth: Vec3 = [
            bx - hz * x - hx * PLACE.back,
            to[1] + MOUTH,
            bz + hx * x - hz * PLACE.back,
          ];
          hush = chief.say(mouth, eye);
          // Not decoded in time, he shouts all the same: the storm has it.
          if (hush || t >= late) {
            from = t;
          }
        }
      } else if ((!on || on.k !== lane) && t < LEAD_TICKS + RUN_TICKS) {
        // The grounding itself does not cut him: he has done long before.
        quiet(t);
      }
      return { faction: chief.faction, lane, color, from, cut, bursts };
    },
    burst(b) {
      bursts = [...bursts.slice(-3), b];
    },
    stop: reset,
  };
};
