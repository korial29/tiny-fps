// A boss's own feet heard, from the snapshots: one down each step's length he walks, and each so often he
// turns on the spot when his turning is given. Never in the air, never standing still.
import type { Vec3 } from '../../../mesh';

/** What `keys` gives at the speed `v` (m/s: metres), between the two either side of it. */
export const strideAt = (keys: readonly (readonly [number, number])[], v: number): number => {
  const k = keys.findIndex(([at]) => at > v);
  if (k < 1) {
    return keys[k ? keys.length - 1 : 0][1];
  }
  const [[a, x], [b, y]] = [keys[k - 1], keys[k]];
  return x + ((y - x) * (v - a)) / (b - a);
};

/** Metres and radians between two snapshots under which he stands. */
const STILL = 0.01;

export const createSteps = (
  /** The metres of a step onto the foot `foot` (0 or 1) at `v` m/s. */
  length: (v: number, foot: number) => number,
  /** The foot `foot` comes down. */
  down: (foot: number) => void,
  /** The radians he turns on the spot a step; never heard turning without. */
  round = Infinity,
) => {
  let stood: Vec3 | undefined;
  let yaw = 0;
  let foot = 0;
  /** How far through the step he is, 0 to 1: a little over half as he sets off. */
  let through = 0.6;
  return {
    /** He is `at`, going at `v`, his look at `look`; `off` the ground, or held by an act that moves his feet itself. */
    see(at: Vec3, v: number, look = 0, off = false): void {
      const far = stood ? Math.hypot(at[0] - stood[0], at[2] - stood[2]) : 0;
      const turned = stood ? Math.abs(Math.atan2(Math.sin(look - yaw), Math.cos(look - yaw))) : 0;
      [stood, yaw] = [at, look];
      const u = Math.max(
        far < STILL ? 0 : far / length(v, foot),
        turned < STILL ? 0 : turned / round,
      );
      if (off || !u) {
        through = 0.6;
        return;
      }
      through += u;
      if (through >= 1) {
        through %= 1;
        down(foot);
        foot = 1 - foot;
      }
    },
    /** The fight is over. */
    end(): void {
      stood = undefined;
    },
  };
};
