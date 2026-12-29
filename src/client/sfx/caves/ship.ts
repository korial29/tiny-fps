// The ship heard (docs/CAVES.md "The way out"): a heavy helicopter's throb, far off before his side calls, that comes down out
// of the sky at the call, touches the ground and idles; then its leaving, a sound a phase. Numbers in mix.ts.
import type { CavesDef } from '../../../shared/caves/types';
import type { Vec3 } from '../../mesh';
import { ARRIVES } from '../../caves/ship/arrival.data';
import { through } from '../../caves/cast/track';
import type { Audio } from '../audio';
import { fadeOf } from '../presence';
import { SOUND } from '../sounds';
import { COMES, LEAVE, PITCH, PLAYED, SHIP } from './mix';

/** Whose it is, by the own class's racks (render/props.ts RackSet). */
export type Whose = keyof typeof PITCH;

export interface ShipSound {
  /**
   * It comes and waits: he is at `eye`, so much under the sky (0 to 1), his side called `since` seconds ago (0 until it has).
   */
  waits(eye: Vec3, sky: number, whose: Whose, since: number): void;
  /** `t` seconds into the scene `leave`, seen from `eye` that looks `yaw`. */
  leaves(t: number, eye: Vec3, yaw: number, whose: Whose): void;
  /** The scene was cut short: what it started ends. */
  cut(): void;
}

/** Metres a placed sound is at its level within (audio.ts NEAR). */
const NEAR = 2;
/** A cue this late, seconds, is not played: the page was away. */
const LATE = 0.3;

/** The values of `keys` at `t`, straight between two. */
const along = (keys: readonly (readonly number[])[], t: number): number[] => {
  const k = keys.findIndex(([at]) => at > t);
  if (k < 1) {
    return keys[k ? keys.length - 1 : 0].slice(1);
  }
  const [a, b] = [keys[k - 1], keys[k]];
  const u = (t - a[0]) / (b[0] - a[0]);
  return a.slice(1).map((v, i) => v + (b[i + 1] - v) * u);
};

export const createShip = (
  audio: Pick<Audio, 'play' | 'loop'>,
  { at: [x, y, z] }: CavesDef['ship'],
): ShipSound => {
  const engine = audio.loop(SOUND.CAVES_ENGINE);
  const at: Vec3 = [x, y + SHIP.up, z];
  let last = -1;
  /** The time since the call at the last frame. */
  let had = 0;
  const stops: (() => void)[] = [];
  return {
    waits(eye, sky, whose, since) {
      last = -1;
      const off = (p: Vec3) => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
      const [dx, dy, dz] = through(ARRIVES[whose].way, since);
      const from: Vec3 = [at[0] + dx, at[1] + dy, at[2] + dz];
      const [power, rate] = along(COMES.power, since);
      const level =
        (SHIP.level * power * sky * SHIP.near) /
        Math.max(SHIP.near, Math.min(COMES.far, off(from)));
      engine.set(level, rate * PITCH[whose], from);
      for (const [cue, id, speed] of [
        [COMES.touch, SOUND.CAVES_LAND, PITCH[whose]],
        [COMES.ramp, SOUND.CAVES_RAMP, COMES.ramp.rate],
      ] as const) {
        if (cue.at > had && cue.at <= since && since - cue.at < LATE) {
          audio.play(id, [x, y, z], cue.db + fadeOf(PLAYED, off([x, y, z]), NEAR), speed);
        }
      }
      had = since;
    },
    leaves(t, eye, yaw, whose) {
      const [level, rate] = along(LEAVE.engine, t);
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
