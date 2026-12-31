// When and where shells fall round the round's first barges: pure of who holds the hill (it changes with the round),
// the lane and the round's tick, so that every screen and every sound has the same. A later wave's barge has none.
import { LEAD_TICKS, RUN_TICKS, bargeOff } from '../../../shared/assault';
import { DECK } from '../../../shared/assault/hull';
import type { LaneState } from '../../../shared/assault/lanes';
import type { BargeLane } from '../../../shared/assault/types';
import { TICK_HZ } from '../../../shared/constants/core';
import { rng } from '../../../shared/maths/rng';
import { ROCK, SPEECH, WHEN, WHERE } from './data';

export interface SeaBurst {
  /** The round's tick it bursts at. */
  at: number;
  /** Where, on the plan. */
  x: number;
  z: number;
  /** Metres from the hull then, and its side: 1 to the right of the heading. */
  off: number;
  side: 1 | -1;
  /** How big its column is, about 1; its own number, 0 to 1. */
  size: number;
  seed: number;
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

type Span = (typeof WHEN)['far'];

const make = (lane: BargeLane, k: number, holder: number): SeaBurst[] => {
  const random = rng(7919 * (k + 1) + 104729 * holder);
  const [dx, dz] = [lane.to[0] - lane.from[0], lane.to[2] - lane.from[2]];
  const d = Math.hypot(dx, dz) || 1;
  const [hx, hz] = [dx / d, dz / d];
  let side: 1 | -1 = random() < 0.5 ? 1 : -1;
  const one = ({ from, to }: Span, u: number, n: number): SeaBurst => {
    // The first and the last stray within the span.
    const w = Math.abs(u + ((random() - 0.5) * 2 * WHEN.stray) / (n - 1));
    const v = Math.min(w, 2 - w);
    const at = Math.round(mix(from, to, v ** WHEN.crowd) * TICK_HZ);
    // The other side three times in four.
    side = random() < 0.75 ? (-side as 1 | -1) : side;
    const ahead = random() < WHERE.ahead;
    const [far, near] = from < SPEECH[1] ? WHERE.far : ahead ? WHERE.on : WHERE.off;
    const wish = mix(far, near, u) + (random() * 2 - 1) * WHERE.loose;
    const off = Math.min(WHERE.most, Math.max(WHERE.least, wish));
    const [ox, oz] = bargeOff(lane, at - LEAD_TICKS);
    let [aside, on] = [off, -random() * WHERE.abeam];
    if (ahead) {
      const a = mix(WHERE.bearing[0], WHERE.bearing[1], random());
      aside = Math.max(WHERE.clear, off * Math.cos(a));
      on = Math.sqrt(off * off - aside * aside);
      // In the water still: further aside rather than on the sand.
      const room = Math.max(0, Math.hypot(ox, oz) - WHERE.short);
      if (on > room) {
        [aside, on] = [Math.sqrt(off * off - room * room), room];
      }
    }
    const across = side * (DECK.half + aside);
    return {
      at,
      x: lane.to[0] + ox + hx * on - hz * across,
      z: lane.to[2] + oz + hz * on + hx * across,
      off,
      side,
      size: mix(0.85, 1.12, random()),
      seed: random(),
    };
  };
  return [WHEN.far, WHEN.close].flatMap(span => {
    const [least, most] = span.many;
    const n = least + Math.floor(random() * (most - least + 1));
    return Array.from({ length: n }, (_, i) => one(span, i / (n - 1), n));
  });
};

const made = new WeakMap<BargeLane, (readonly SeaBurst[])[]>();
const NONE: readonly SeaBurst[] = [];

/**
 * The bursts round the barge on lane `k` of `lanes`, in their order, while `holder` (0 or 1) holds the hill: those of the
 * round's first barge, whose times are `times`; none for any other. The same list at each call.
 */
export const burstsOf = (
  lanes: readonly BargeLane[],
  k: number,
  times: LaneState | undefined,
  holder = 1,
): readonly SeaBurst[] => {
  if (times?.start !== LEAD_TICKS) {
    return NONE;
  }
  const lane = lanes[k];
  let all = made.get(lane);
  if (!all) {
    made.set(lane, (all = []));
  }
  return (all[holder] ??= make(lane, k, holder));
};

/** How hard a burst `off` metres from the hull is on it: 1 at the nearest, 0 at the furthest. */
export const nearness = (off: number) => (WHERE.most - off) / (WHERE.most - WHERE.least);

/** How the hull is knocked at the round's tick `t` by `bursts`: its roll, its heave, and the share of the swell's motion left. */
export const rock = (
  bursts: readonly SeaBurst[],
  t: number,
): [roll: number, heave: number, swell: number] => {
  let [roll, heave, left] = [0, 0, 1];
  for (const { at, off, side } of bursts) {
    const s = (t - at) / TICK_HZ;
    if (s > 0 && s < ROCK.over && t < LEAD_TICKS + RUN_TICKS) {
      const out = 1 - s / ROCK.over;
      const k = (0.45 + 0.55 * nearness(off)) * Math.exp(-s / ROCK.decay) * out;
      const a = (2 * Math.PI * s) / ROCK.period;
      // Up on the burst's side first.
      roll -= side * ROCK.roll * k * Math.sin(a);
      heave += ROCK.heave * k * Math.sin(a);
      left = Math.min(left, 1 - Math.min(1, s / 0.05) * out);
    }
  }
  return [roll, heave, left];
};
