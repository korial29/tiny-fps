// The drop's flight, pure: where the ship is at `t` seconds from the landing (the drop's due,
// negative before), relative to where it sets down, in its own frame: how high, how far back along
// its heading (it comes in nose first and leaves nose first), its pitch and roll, the ramp's
// opening (0 shut, 1 down) and the fans' thrust (0 to 1). Undefined outside the flight.
import { FLIGHT } from './data';

export interface Pose {
  /** Metres over the spot. */
  up: number;
  /** Metres along its heading: negative behind the spot (coming in), positive past it (leaving). */
  ahead: number;
  /** Radians, nose up positive; and the roll, right wing down positive. */
  pitch: number;
  roll: number;
  ramp: number;
  thrust: number;
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
/** A curve of 0 to 1 that slows into its end: no jolt where the next phase takes over. */
const out3 = (x: number) => 1 - (1 - x) ** 3;

export const poseAt = (t: number): Pose | undefined => {
  const F = FLIGHT;
  if (t < F.IN || t > F.GONE) {
    return undefined;
  }
  // A slow drift on every axis, out of step with each other, so the hover is never still; `w`
  // weighs it, so that no phase starts with a jump.
  const drift = (k: number, w: number) => k * Math.sin(t * w + w * 3.1);
  const sway = (w: number) => ({
    up: drift(0.12, 2.3) * w,
    ahead: drift(0.15, 1.3) * w,
    pitch: (drift(0.02, 1.9) + drift(0.008, 3.7)) * w,
    roll: (drift(0.03, 0.9) + drift(0.012, 2.7)) * w,
  });
  const ramp =
    t < F.RAMP_OPEN
      ? 0
      : t < 0
        ? smooth(clamp((t - F.RAMP_OPEN) / -F.RAMP_OPEN))
        : 1 - smooth(clamp((t - F.RAMP_SHUT) / (F.LIFT - F.RAMP_SHUT - 0.1)));
  if (t < F.SETTLE) {
    // In from far and high: it slows to the hover over the spot, nose down while it flies, up as it brakes.
    const s = (t - F.IN) / (F.SETTLE - F.IN);
    const e = out3(s);
    const w = sway(smooth(clamp((s - 0.6) / 0.4)));
    return {
      up: F.HOVER + (F.HIGH - F.HOVER) * (1 - s) ** 2 + w.up,
      ahead: -F.APPROACH * (1 - e) + w.ahead,
      pitch: -0.16 * (1 - s) ** 2 + 0.2 * Math.sin(Math.PI * s) ** 4 + w.pitch,
      roll: w.roll,
      ramp,
      thrust: 1,
    };
  }
  if (t < F.DOWN) {
    // The hover, then down onto the skids: the sway dies as it sits.
    const s = (t - F.SETTLE) / (F.DOWN - F.SETTLE);
    const w = sway(1 - smooth(s));
    return {
      up: F.HOVER * (1 - smooth(s)) + w.up,
      ahead: w.ahead,
      pitch: w.pitch,
      roll: w.roll,
      ramp,
      thrust: 1,
    };
  }
  if (t < F.LIFT) {
    // On the ground: the hull settles on its struts with a small bounce, the fans idle.
    const s = t - F.DOWN;
    const bounce = -0.06 * Math.exp(-4 * s) * Math.sin(9 * s);
    return { up: bounce, ahead: 0, pitch: bounce * 0.2, roll: 0, ramp, thrust: 0.45 };
  }
  // Up and away: it climbs first, then dips its nose and goes.
  const s = (t - F.LIFT) / (F.GONE - F.LIFT);
  const w = sway(smooth(clamp(s * 4)));
  return {
    up: F.HIGH * 1.4 * s ** 1.6 + w.up,
    ahead: F.APPROACH * 1.3 * s ** 2.4 + w.ahead,
    pitch: -0.18 * smooth(clamp(s * 2.5)) + 0.04 * Math.sin(Math.PI * clamp(s * 5)) + w.pitch,
    roll: w.roll,
    ramp: 0,
    thrust: 1,
  };
};
