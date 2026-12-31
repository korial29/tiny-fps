// The chief's body in his special attacks from frame to frame (data/specials.ts): what each lays over his guard, and what no
// moment says, all of it in a row of the bearing's own (bearing.ts): his feet as he turns round, the turn he cannot stop, his breath
// once he is winded, the fist he leans on. By the attack's own seconds, his heading and his id: the same for every client.
import { SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { blowsOf } from '../../../shared/caves/chief/state';
import { TICK_HZ } from '../../../shared/constants/core';
import { clamp } from '../../../shared/maths/clamp';
import { TAU } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { drift } from '../../ready/life';
import { ease } from '../../shape/ease';
import type { Attack } from '../attack';
import { STAND } from '../data/carry';
import { LATE } from '../data/moves';
import {
  CRESCENT_KEYS,
  HEAVE,
  LAGS,
  OWN,
  PIVOT,
  PROPS,
  REELS,
  SLAM_KEYS,
  STAYS,
  WHIRL_KEYS,
} from '../data/specials';
import { AT, PART_OF, along, trackOf } from '../keys';
import type { Track } from '../keys';

/** What he does of his own in one, over a row of keys.ts. */
export interface Own {
  /** How much he stands on his rest pose, not on the gait's. */
  w: number;
  /** How much he is turning round; the way he goes as he does. */
  whirl: number;
  way: number;
  /** Radians he is still going round by. */
  spun: number;
  /** How much his left fist is on his thigh. */
  prop: number;
}
export const createOwn = (): Own => ({ w: 0, whirl: 0, way: 0, spun: 0, prop: 0 });

const tracks = ({ once, low }: typeof SLAM_KEYS) => [trackOf(once, STAND), trackOf(low, STAND)];
const whirl = trackOf(WHIRL_KEYS, STAND);
const [SLAMS, CUTS, ROUNDS] = [tracks(SLAM_KEYS), tracks(CRESCENT_KEYS), [whirl, whirl]];
const TRACKS: Partial<Record<Attack['kind'], Track[]>> = {
  slam: SLAMS,
  crescent: CUTS,
  whirl: ROUNDS,
};
const ACT: Partial<Record<Attack['kind'], number>> = {
  slam: SPECIAL.SLAM,
  crescent: SPECIAL.CRESCENT,
};
const blows = Object.fromEntries(
  (['slam', 'crescent'] as const).map(kind => [
    kind,
    [false, true].map(low => blowsOf(ACT[kind]!, low).map(t => t / TICK_HZ)),
  ]),
);
/** Seconds from its start to the end of the whirl. */
const [TURNS, STOPS] = [WHIRL.warn / TICK_HZ, (WHIRL.warn + WHIRL.ticks) / TICK_HZ];

export const isSpecial = (a: Attack | undefined): boolean => !!a && a.kind in TRACKS;

/** The special `a` over the carry, into `v`: no part of him is late at a blow. */
export const layOn = (v: number[], a: Attack): void => {
  const t = a.t ?? 0;
  let free = 1;
  for (const at of blows[a.kind]?.[+!!a.low] ?? []) {
    free = Math.min(free, ease(Math.abs(t - at) / LAGS.near));
  }
  const track = TRACKS[a.kind]![+!!a.low];
  for (let j = 0; j < v.length; j++) {
    v[j] += along(track, j, t - free * LAGS.by * LATE[PART_OF[j]]);
  }
};

const between = (keys: readonly (readonly [number, number])[], t: number): number => {
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const [[a, x], [b, y]] = [keys[i - 1], keys[i]];
      return x + (y - x) * ease((t - a) / (b - a));
    }
  }
  return keys.at(-1)![1];
};

/** The foot `sd` (-1 left, 1 right) at `turned` radians off his way, into `v`: on the ground for the half turn its hip leads. */
const pivot = (v: number[], sd: 1 | -1, turned: number, half: number, w: number): void => {
  // -1 as it comes down, 0 under its hip, 1 as it leaves, then back round.
  const from = turned + (sd > 0 ? Math.PI : 0);
  const a = Math.atan2(Math.sin(from), Math.cos(from)) / (Math.PI / 2);
  const own = (k: number): [number, number] => {
    const th = (k * Math.PI) / 2;
    const [c, s] = [Math.cos(PIVOT.stays * th), Math.sin(PIVOT.stays * th)];
    // Along his way and to its left, in his own frame; the right foot's half turn turns both.
    const [x, z] = [Math.sin(th), Math.cos(th)];
    return [(-k * half * x - PIVOT.off * c) * -sd, (-k * half * z + PIVOT.off * s) * -sd];
  };
  const up = Math.abs(a) > 1;
  const k = a > 0 ? (a - 1) / 2 : (a + 3) / 2;
  const [out, back] = [own(1), own(-1)];
  const [r, f] = up ? out.map((o, i) => o + (back[i] - o) * ease(k)) : own(a);
  // Round the outside of the leg he stands on.
  const wide = up ? sd * 0.6 * PIVOT.off * Math.sin(Math.PI * k) : 0;
  const lift = up ? PIVOT.lift * Math.sin(Math.PI * k) : 0;
  const yaw = up ? PIVOT.yaw * (2 * ease(k) - 1) : -PIVOT.yaw * a;
  const heel = up ? -PIVOT.heel * (1 - k) ** 2 : -PIVOT.heel * clamp(a) ** 3;
  const at = sd > 0 ? AT.right : AT.left;
  // From where his rest pose has it, under his hip.
  [r + wide - sd * 0.1, f, lift, yaw, heel].forEach((n, i) => (v[at + i] += (n - v[at + i]) * w));
};

/** His row `v` and his collarbones `collar`, `dt` seconds on, once the special `a` (none out of one) is laid on it; `t` his clock. */
export const ownOn = (
  o: Own,
  v: number[],
  collar: number[],
  a: Attack | undefined,
  p: PlayerState,
  t: number,
  dt: number,
): void => {
  const k = 1 - Math.exp(-OWN * dt);
  const on = isSpecial(a);
  o.w += (+on - o.w) * k;
  // Between the gait's legs and his own neither foot is under the ground.
  for (const at of [AT.left, AT.right]) {
    v[at + 2] += 0.06 * o.w * (1 - o.w);
  }
  const round = a?.kind === 'whirl' ? (a.t ?? 0) : undefined;
  const since = round === undefined ? -1 : round - STOPS;
  if (round !== undefined && round < 0.05) {
    o.way = p.yaw;
  }
  if (since < 0 && Math.hypot(p.vx, p.vz) > 1) {
    o.way = Math.atan2(-p.vx, -p.vz);
  }
  const turning = round === undefined || since >= 0.02 ? 0 : ease((round - 0.12) / 0.3);
  o.whirl = turning || o.whirl * (1 - k);
  o.spun = since > 0 ? WHIRL.spin * since * Math.exp(-since / REELS) : o.spun * (1 - k);
  o.prop = since > 0 ? between(PROPS, since) : o.prop * (1 - k);
  if (o.whirl > 0.01) {
    const pace = round! > TURNS ? WHIRL.pace : 0;
    const half = Math.min(PIVOT.most, (pace * Math.PI) / WHIRL.spin / 2);
    pivot(v, -1, p.yaw - o.way, half, o.whirl);
    pivot(v, 1, p.yaw - o.way, half, o.whirl);
    // Down as each foot takes him.
    v[AT.hips + 1] += 0.018 * o.whirl * Math.cos(2 * (p.yaw - o.way) + 0.6);
  }
  if (Math.abs(o.spun) > 1e-3) {
    for (const at of [AT.left, AT.right]) {
      const by = STAYS * o.spun;
      const [r, f, c, n] = [v[at], v[at + 1], Math.cos(by), Math.sin(by)];
      const side = r + (at === AT.left ? -0.1 : 0.1);
      v[at] += side * c + f * n - side;
      v[at + 1] = f * c - side * n;
      v[at + 3] -= (by * 180) / Math.PI;
    }
  }
  if (since > 0) {
    const left = clamp(since / (WHIRL.after / TICK_HZ));
    const [fast, slow] = HEAVE.hz;
    const deep = ease(since / 0.35) * ease((1 - left) / 0.3) * (1 + 0.22 * drift(t, p.id + 9, 1.3));
    const at = TAU * (fast * since - ((fast - slow) * since * left) / 2);
    const breath = (late: number) => {
      const s = Math.sin(at - late + 0.35 * Math.sin(at - late));
      return deep * s;
    };
    v[AT.chest + 1] -= HEAVE.chest * breath(0);
    v[AT.spine + 1] -= HEAVE.spine * breath(-0.5);
    v[AT.head + 1] += HEAVE.head * breath(0.7);
    v[AT.hips + 1] += HEAVE.hips * breath(-0.8);
    collar[0] += HEAVE.collar * breath(0.25);
    collar[2] += 0.8 * HEAVE.collar * breath(0.4);
  }
};
