// The ship heard (docs/CAVES.md "The way out"): its engines as it waits in the clearing, from the canyon's mouth on, then
// its leaving, a sound a phase. Numbers in mix.ts.
import type { CavesDef } from '../../../shared/caves/types';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { SOUND } from '../sounds';
import { LEAVE, PITCH, SHIP } from './mix';

/** Whose it is, by the own class's racks (render/props.ts RackSet). */
export type Whose = keyof typeof PITCH;

export interface ShipSound {
  /** It waits, he is at `eye`, so much under the sky (0 to 1). */
  waits(eye: Vec3, sky: number, whose: Whose): void;
  /** `t` seconds into the scene `leave`, seen from `eye` that looks `yaw`. */
  leaves(t: number, eye: Vec3, yaw: number, whose: Whose): void;
  /** The scene was cut short: what it started ends. */
  cut(): void;
}

const engineAt = (t: number): [level: number, rate: number] => {
  const keys = LEAVE.engine;
  const k = keys.findIndex(([at]) => at > t);
  if (k < 1) {
    const [, v, r] = k ? keys[keys.length - 1] : keys[0];
    return [v, r];
  }
  const [[t0, v0, r0], [t1, v1, r1]] = [keys[k - 1], keys[k]];
  const u = (t - t0) / (t1 - t0);
  return [v0 + (v1 - v0) * u, r0 + (r1 - r0) * u];
};

export const createShip = (
  audio: Pick<Audio, 'play' | 'loop'>,
  { at: [x, y, z] }: CavesDef['ship'],
): ShipSound => {
  const engine = audio.loop(SOUND.CAVES_ENGINE);
  const at: Vec3 = [x, y + SHIP.up, z];
  let last = -1;
  const stops: (() => void)[] = [];
  return {
    waits(eye, sky, whose) {
      last = -1;
      const d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
      engine.set((SHIP.level * sky * SHIP.near) / Math.max(SHIP.near, d), PITCH[whose], at);
    },
    leaves(t, eye, yaw, whose) {
      const [level, rate] = engineAt(t);
      // The camera follows it: ahead of him all the way.
      const ahead: Vec3 = [eye[0] - 6 * Math.sin(yaw), eye[1] + 1, eye[2] - 6 * Math.cos(yaw)];
      engine.set(level, rate * PITCH[whose], ahead);
      for (const [cue, id] of [
        [LEAVE.spin, SOUND.CAVES_SPIN],
        [LEAVE.ramp, SOUND.CAVES_RAMP],
        [LEAVE.lift, SOUND.CAVES_LIFT],
      ] as const) {
        if (cue.at > last && cue.at <= t) {
          const pitch = id === SOUND.CAVES_RAMP ? 1 : PITCH[whose];
          const stop = audio.play(id, undefined, cue.db, pitch);
          if (stop) {
            stops.push(stop);
          }
        }
      }
      last = t;
    },
    cut() {
      last = -1;
      stops.splice(0).forEach(stop => stop());
      engine.set(0, 1, at);
    },
  };
};
