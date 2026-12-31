// The landing barges heard (the user, 2026-12-22: "a motor noise and a ramp that opens brutally"),
// a chunk loaded with the landing's places (play/match.ts): each barge's diesel, looped at its
// stack while it runs in, spun down as it grounds and revved again as it backs off; its ramp
// dropped open at its bow. Both from the round's clock and each
// lane's times, as the barges are drawn (motion.ts).
import { OFF } from '../../../shared/assault/hull';
import type { LaneState } from '../../../shared/assault/lanes';
import type { WorldDef } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Audio, Loop } from '../../sfx/audio';
import { HEARD, RAMP_AT, STACK_AT, THROTTLE } from '../../sfx/barge/data';
import { BARGE_SOUNDS, bargeSamples } from '../../sfx/barge/render';
import { SOUND } from '../../sfx/sounds';
import { barges } from './motion';
import type { BargePose } from './motion';

export interface BargeSound {
  /**
   * The round's tick the barges are drawn at (Predictor.landing(); undefined: none), the eye, the lanes' times, and what the engines'
   * volume is times: under 1 while the leader speaks (assault/leader/crew.ts duck()).
   */
  frame(t: number | undefined, eye: Vec3, times?: readonly LaneState[], under?: number): void;
}

/**
 * The engine's [volume, speed] `since` s after its barge's grounding (negative: running in), `out` s
 * after it backed off: revved THROTTLE.start into the usual OFF aground, so as much before it goes.
 */
export const throttle = (since: number, out = since - OFF): [number, number] => {
  const { spin, low, start, rev } = THROTTLE;
  const tau = OFF + out;
  if (since < 0 || tau >= start + rev) {
    return [1, 1];
  }
  if (since < spin) {
    const k = since / spin;
    return [(1 - k) ** 2, 1 - (1 - low) * k];
  }
  if (tau < start) {
    return [0, low];
  }
  const k = (tau - start) / rev;
  return [k, low + (1 - low) * k];
};

/** The engine's fader at `d` m: full within HEARD.near, the inverse law past it, faded out to HEARD.far. */
export const heardAt = (d: number): number => {
  const { near, fade, far } = HEARD;
  const out = d <= fade ? 1 : Math.max(0, (far - d) / (far - fade));
  return out * Math.min(1, near / Math.max(d, 1e-3));
};

/** A point `ahead` m before barge `p`'s turning point along its heading and `up` m over its deck. */
const along = (p: BargePose, ahead: number, up: number): Vec3 => [
  p.at[0] - Math.sin(p.yaw) * ahead,
  p.at[1] + up,
  p.at[2] - Math.cos(p.yaw) * ahead,
];

export const createBargeSound = (
  def: Pick<WorldDef, 'assault'>,
  audio: Pick<Audio, 'bank' | 'loop' | 'play'>,
): BargeSound => {
  for (const id of BARGE_SOUNDS) {
    audio.bank(id, bargeSamples(id));
  }
  const lanes = def.assault?.barges ?? [];
  /** Three engines a lane: the last barge to set out, the one before it on its way off, the one to come (BargePose.nth). */
  const engines: Loop[][] = lanes.map(() => [0, 1, 2].map(() => audio.loop(SOUND.BARGE_ENGINE)));
  /** When each lane's barge whose ramp was heard set out, and whether its barge was running in last frame. */
  const slammed: number[] = lanes.map(() => -1);
  const ran: boolean[] = lanes.map(() => false);
  /** Where each engine was last heard: a placed loop is placed from its first set on (Loop.set()). */
  const spots: Vec3[][] = lanes.map(l => [0, 1, 2].map(() => [...l.from] as Vec3));
  const quiet = (k: number, i: number) => engines[k][i].set(0, THROTTLE.low, spots[k][i]);
  const hush = () => lanes.forEach((_, k) => [0, 1, 2].forEach(i => quiet(k, i)));

  return {
    frame(t, eye, times, under = 1) {
      if (t === undefined || !(t >= 0)) {
        ran.fill(false);
        hush();
        return;
      }
      const heard = lanes.map(() => [false, false, false]);
      for (const p of barges(lanes, t, times)) {
        const i = p.nth;
        heard[p.lane][i] = true;
        const stack = along(p, -STACK_AT.aft, STACK_AT.up);
        const [v, r] = throttle(p.since, p.out);
        const d = Math.hypot(stack[0] - eye[0], stack[1] - eye[1], stack[2] - eye[2]);
        spots[p.lane][i] = stack;
        engines[p.lane][i].set(v * heardAt(d) * under, r, stack);
        if (i) {
          continue;
        }
        // The ramp, once a wave, as its barge grounds in view of the clock: not on joining late.
        if (ran[p.lane] && !p.running && slammed[p.lane] != p.start && p.since < 0.5) {
          slammed[p.lane] = p.start;
          audio.play(SOUND.BARGE_RAMP, along(p, RAMP_AT.ahead, RAMP_AT.up));
        }
        ran[p.lane] = p.running;
      }
      // A lane whose barge has gone, or with none before it yet (the round's first wave).
      heard.forEach((on, k) => on.forEach((h, i) => h || quiet(k, i)));
    },
  };
};
