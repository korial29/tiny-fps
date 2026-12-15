// The pistol's punch (the user, 2026-12-12: a feeling of power at a shot for every click): the own
// look that climbs with a series and comes back down by itself, the shots and the landed hits that
// rise in pitch as they follow each other, and the body a ball struck, jolted from where it came.
import { MAX_PITCH, PLAYER_R } from '../../shared/constants/core';
import { CHARGE_MAX, PLASMA_R } from '../../shared/constants/guns';
import { heightOf } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Burst } from './balls';

/** How hard a plain shot kicks the gun and the view, as Effects.fire() counts: half again a rifle's. */
export const PUNCH = 2;
/** Steps after a shot before the look comes back down, and the share of the climb each step gives back. */
const CLIMB = { rest: 9, back: 0.16 };
/** A series: the ms that keep it going, how much each of it raises the pitch, and the most that count. */
const SHOTS = { gap: 350, up: 0.018, most: 6 };
const HITS = { gap: 900, up: 0.07, most: 8 };
/** Metres a burst may be off a body's cylinder and still be on it: the body is drawn a little late. */
const SLACK = 0.45;

/** The look's climb not yet given back, the steps since the last shot, and the pitch as left by the last step. */
export interface Climb {
  up: number;
  rest: number;
  pitch: number;
}
export const climb = (): Climb => ({ up: 0, rest: 0, pitch: 0 });

/** A shot threw the look up by `k` radians. */
export const climbed = (c: Climb, k: number) => {
  c.up += k;
  c.rest = 0;
};

/**
 * A step's end: past the rest the look comes back down by what the shots threw it up, less what
 * the player has pulled down himself since the last step, so it never goes under his own aim.
 */
export const settle = (c: Climb, ctl: { pitch: number }, shot: boolean) => {
  if (!shot) {
    c.up = Math.max(0, c.up - Math.max(0, c.pitch - ctl.pitch));
    if (++c.rest > CLIMB.rest && c.up > 0) {
      const d = c.up < 1e-4 ? c.up : c.up * CLIMB.back;
      ctl.pitch = Math.max(-MAX_PITCH, ctl.pitch - d);
      c.up -= d;
    }
  }
  c.pitch = ctl.pitch;
};

/** A run of shots or hits: how many so far, and when the last was (ms). */
export interface Series {
  n: number;
  at: number;
}
export const series = (): Series => ({ n: 0, at: -Infinity });

const next = (s: Series, now: number, k: typeof SHOTS): number => {
  s.n = now - s.at <= k.gap ? Math.min(s.n + 1, k.most) : 0;
  s.at = now;
  return 1 + k.up * s.n;
};
/** The pitch of the next shot of a series, and of the next hit: up a little each, back to 1 after a pause. */
export const shotPitch = (s: Series, now: number) => next(s, now, SHOTS);
export const hitPitch = (s: Series, now: number) => next(s, now, HITS);

/**
 * The tail after a series (the user, 2026-12-15): once `least` shots or more have followed each
 * other and none came for `after` ms (over the 116 ms between two fast shots), the gun cools.
 */
const TAIL = { least: 3, after: 140 };
/** Whether series `s` has just stopped long enough for its tail; once a series (`done` keeps its last shot). */
export const cooled = (s: Series, now: number, done: { at: number }): boolean => {
  if (s.n + 1 < TAIL.least || now - s.at < TAIL.after || done.at === s.at) {
    return false;
  }
  done.at = s.at;
  return true;
};

/** Whether `p` holds the plasma pistol: the marine's or the Hunter's (`sided`), no ninja's bow. */
export const pistolIn = (p: PlayerState, hunter: boolean, ninja: boolean): boolean =>
  !ninja &&
  hunter === !!p.sided &&
  !p.wield &&
  !p.fists &&
  !p.railed &&
  !p.rifled &&
  !p.flaked &&
  !p.rocketed;

/** Whether a burst is a pistol's plasma, plain or charged. */
export const plasma = ([, k]: Burst): boolean => k >= 1 && k <= CHARGE_MAX;
/**
 * A laser rifle's round on a body (the user, 2026-12-12: the pistol's impact), 20 a second: the
 * share of the pistol's jolt, so that he shudders and is not pinned back, and its thud's gap (ms),
 * dB and pitch.
 */
export const ROUND = { jolt: 0.45, gap: 90, db: 1, rate: 1.25 };

/** The player a ball burst on at `at`, the nearest whose body it touches; undefined on the world. */
export const bodyAt = (at: Vec3, players: PlayerState[]): PlayerState | undefined => {
  let best = PLAYER_R + PLASMA_R + SLACK;
  let on: PlayerState | undefined;
  for (const p of players) {
    const d = Math.hypot(at[0] - p.x, at[2] - p.z);
    if (d < best && at[1] > p.y - PLASMA_R && at[1] < p.y + heightOf(p) + PLASMA_R) {
      [best, on] = [d, p];
    }
  }
  return on;
};

/**
 * The jolt of a ball flying `d` that struck `p` at `at`, in his own axes: how far it throws him back
 * (1 from the front, -1 from behind, times `k`) and which shoulder goes with it (1 his right, -1
 * his left).
 */
export const joltOf = (p: PlayerState, at: Vec3, d: Vec3, k = 1): [number, number] => {
  const l = Math.hypot(d[0], d[2]) || 1;
  const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const back = (k * (d[0] * sin + d[2] * cos)) / l;
  const side = ((at[0] - p.x) * cos - (at[2] - p.z) * sin) / PLAYER_R;
  return [back, Math.max(-1, Math.min(1, side))];
};
