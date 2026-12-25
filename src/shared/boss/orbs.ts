// The Dictator's balls of energy (docs/BOSS.md "SHELL"; the user, 2026-12-25: "a mini game where you
// dodge balls of energy, not rockets"). A burst is one throw; orbsOf() gives every ball's place at any
// age, whole or not: the room hits with it, the client draws with it, the bots dodge with it.
// What a wall does to them is flights.ts's. Numbers in acts.ts.
import { PLAYER_R, TICK_HZ } from '../constants/core';
import type { Burst } from '../types';
import {
  FANS,
  LEAVE,
  ORB_FADE,
  ORB_GRACE,
  ORB_GROW,
  ORB_R,
  ORB_TELL,
  ORB_Y,
  RINGS,
  SHOVE_WIND,
  SPIRAL,
  WAVE,
} from './acts';

/** What a burst is (Burst.kind). PUSH has no ball: the shell's shove told, SHOVE_WIND ticks before it comes. */
export const BURST = { SPIRAL: 0, RING: 1, FAN: 2, WAVE: 3, PUSH: 4 } as const;

/** Ticks a PUSH stays told after it came, for a snapshot to carry it. */
const PUSHED = 12;

/** A ball: its middle, and its size, 0 (not yet, or gone) to 1 (whole: it hurts then alone). */
export interface Orb {
  x: number;
  y: number;
  z: number;
  s: number;
}

type Point = readonly [x: number, y: number, z: number, ...rest: number[]];

/** Steps a turn of a burst's yaw and a radian of its pitch on the wire: the room throws by them too, so both sides have the same balls. */
export const [YAW_STEPS, PITCH_STEPS] = [65536, 10000];
export const yawOn = (yaw: number): number =>
  ((Math.round((yaw * YAW_STEPS) / (2 * Math.PI)) % YAW_STEPS) + YAW_STEPS) % YAW_STEPS;
export const yawOff = (n: number): number => (n * 2 * Math.PI) / YAW_STEPS;

/** A burst just told, its angles as the wire has them. Bit 0 of `seed` is the way its balls curl, the rest is free. */
export const burst = (kind: number, yaw: number, pitch: number, seed: number): Burst => ({
  kind,
  t: 0,
  yaw: yawOff(yawOn(yaw)),
  pitch: Math.round(pitch * PITCH_STEPS) / PITCH_STEPS,
  seed: seed & 255,
});

/** The tick, on the snapshots' clock (a u16 that wraps), burst `b` was told, `b` as the snapshot of `tick` has it: the same in each one, it names the burst. */
export const bornAt = (tick: number, b: Burst): number => (tick - b.t) & 0xffff;

/** The way a burst's balls curl: 1 is counter-clockwise from above. */
export const wayOf = (b: Pick<Burst, 'seed'>): number => (b.seed & 1 ? 1 : -1);

/** Each kind's flight: its speed out and aside, its range. */
const PACES = [SPIRAL, RINGS, FANS, WAVE] as const;

/** Ticks after a burst is told that its last ball leaves. */
export const lastLeaves = (kind: number): number =>
  ORB_TELL + (kind === BURST.SPIRAL ? (SPIRAL.shots - 1) * SPIRAL.every : 0);

/** Ticks a burst lasts, told to its last ball gone. */
export const lifeOf = (kind: number): number =>
  kind === BURST.PUSH
    ? SHOVE_WIND + PUSHED
    : lastLeaves(kind) + Math.ceil(((PACES[kind].range - LEAVE) / PACES[kind].v) * TICK_HZ);

/** The turn a ball of `kind` curling `way` has made round him once `r` metres off his middle. */
export const turned = (kind: number, way: number, r: number): number =>
  way * PACES[kind].curl * Math.log(Math.max(r, LEAVE) / LEAVE);

/** The pitch of a fan whose balls pass `up` metres over the arena's floor, `r` off his middle. */
export const pitchTo = (r: number, up: number): number => {
  const d = Math.max(1, r - LEAVE);
  return Math.atan((up - FANS.y + FANS.drop * d * d) / d);
};

/** How many balls each kind has. */
const COUNTS = [SPIRAL.arms * SPIRAL.shots, RINGS.doors * RINGS.n, FANS.n, WAVE.n, 0];

/** Ball `i`'s bearing as it leaves, off its burst's yaw. */
const bearing = (kind: number, way: number, i: number): number => {
  switch (kind) {
    case BURST.SPIRAL: {
      const shot = Math.floor(i / SPIRAL.arms);
      const arm = ((i % SPIRAL.arms) * 2 * Math.PI) / SPIRAL.arms;
      return arm + (way * SPIRAL.turn * shot * SPIRAL.every) / TICK_HZ;
    }
    case BURST.RING: {
      // The yaw is the middle of a door.
      const span = (2 * Math.PI) / RINGS.doors;
      const k = i % RINGS.n;
      return (
        span * Math.floor(i / RINGS.n) + RINGS.open / 2 + ((span - RINGS.open) * k) / (RINGS.n - 1)
      );
    }
    case BURST.FAN:
      return (i - (FANS.n - 1) / 2) * FANS.apart;
    default:
      return (i * 2 * Math.PI) / WAVE.n;
  }
};

/**
 * Every ball of burst `b` at the age `t` (ticks since it was told, b.t in a snapshot; any fraction),
 * thrown from the arena's floor point `o` (lairOf().arena), into `out`: ball i is always out[i], one
 * not there yet or gone has the size 0. No wall here: flights.ts stopped() says which are gone.
 */
export const orbsOf = (b: Burst, t: number, o: Point, out: Orb[] = []): Orb[] => {
  const n = COUNTS[b.kind] ?? 0;
  out.length = Math.min(out.length, n);
  if (!n) {
    return out;
  }
  const { v, range } = PACES[b.kind];
  const way = wayOf(b);
  const rise = Math.tan(b.pitch);
  for (let i = 0; i < n; i++) {
    const orb = (out[i] ??= { x: 0, y: 0, z: 0, s: 0 });
    const leaves =
      ORB_TELL + (b.kind === BURST.SPIRAL ? Math.floor(i / SPIRAL.arms) * SPIRAL.every : 0);
    const gone = Math.max(0, t - leaves);
    const r = LEAVE + (v * gone) / TICK_HZ;
    const grown = Math.min(1, (t - leaves + ORB_GROW) / ORB_GROW);
    const left = ((range - r) * TICK_HZ) / (v * ORB_FADE);
    orb.s = Math.max(0, Math.min(grown, left));
    const a = b.yaw + bearing(b.kind, way, i) + turned(b.kind, way, r);
    const d = r - LEAVE;
    orb.x = o[0] - Math.sin(a) * r;
    orb.z = o[2] - Math.cos(a) * r;
    orb.y =
      o[1] +
      (b.kind === BURST.FAN
        ? FANS.y + d * rise - FANS.drop * d * d
        : b.kind === BURST.WAVE
          ? WAVE.y
          : ORB_Y);
  }
  return out;
};

/** How far the middle of a ball at (x, y, z) must come to a body's core to hurt it. */
const NEAR = ORB_R + PLAYER_R - ORB_GRACE;

/** Whether a ball at (x, y, z) touches the body `tall` metres high whose feet are at (px, py, pz). */
export const touches = (
  x: number,
  y: number,
  z: number,
  px: number,
  py: number,
  pz: number,
  tall: number,
): boolean => {
  const [low, high] = [py + PLAYER_R, py + Math.max(PLAYER_R, tall - PLAYER_R)];
  const dy = y - Math.max(low, Math.min(high, y));
  return (x - px) ** 2 + dy ** 2 + (z - pz) ** 2 < NEAR ** 2;
};
