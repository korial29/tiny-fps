// How a guard bears his halberd from frame to frame (data/moves.ts): the carry, alive, and over it his blow, the parry
// that beats it aside, or what a scene has him do; and the halberd let go of as he goes down (drop.ts). Drawing only.
// Everything goes by the clock, his id and his own state: the same for every client.
import { clamp } from '../../shared/maths/clamp';
import { TAU } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import { drift, dwell } from '../ready/life';
import { ease } from '../shape/ease';
import type { Runner } from '../soldier/types';
import { poled } from './attack';
import type { Attack } from './attack';
import { OPEN, SWING, THRUST } from './data/blows';
import { RUN, STAND } from './data/carry';
import {
  BREATH,
  BROKEN,
  KNOCKED,
  COLLAR,
  LATE,
  LEADS,
  LIFE,
  PACED,
  SETTLES,
  SHARE,
  SHIFT,
  SHOCKED,
  TAKEN,
  STEPS,
  TREAD,
  VARIED,
} from './data/moves';
import { fallOn, letGo } from './drop';
import type { Dropped } from './drop';
import { AT, N, PART_OF, along, flat, trackOf } from './keys';
import type { Track } from './keys';
import { partOf } from './stage';
import { chief } from './led';
import { createOwn, isSpecial } from './specials/own';
import type { Own } from './specials/own';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';

export interface Bearing {
  /** His body and the halberd now, a row of numbers (keys.ts). */
  v: number[];
  /** What a blow broken off has left in him, and the seconds since. */
  left: number[];
  since: number;
  /** Seconds since his halberd was beaten aside, and how hard; the stumble last seen. */
  open: number;
  hard: number;
  stun: number;
  /** The blow drawn last, and how many so far: no two alike. */
  blow?: Attack;
  n: number;
  /** How much he carries it as on the move, and how much his feet are the gait's; each stride's phase is the gait's. */
  run: number;
  feet: number;
  /** What a scene has him do (stage.ts), over his guard: its way, and when in it. */
  act?: { track: Track; at: number };
  /** Where the halberd is, from its butt, as last posed, and the frame before. */
  at: Vec3;
  q: Quat;
  was?: Vec3[];
  /** How far up it the leading hand is, and the blade's turn in it, radians. */
  grip: number;
  roll: number;
  /** His collarbones, up and forth, the right then the left (degrees); his neck's turn, and the seconds it has not followed yet. */
  collar: number[];
  neck: Quat;
  owed: number;
  /** His neck's share of the way his head goes. */
  share: number;
  /** Seconds what is left of the last one broken off lasts. */
  fades: number;
  /** What a special attack has him do besides (specials/moves.ts). */
  own: Own;
  /** Fallen out of his hands. */
  loose?: Dropped;
}

const [STOOD, RAN] = [flat(STAND), flat(RUN)];
const BLOWS = { thrust: trackOf(THRUST, STAND), swing: trackOf(SWING, STAND) };
const OPENED = trackOf(OPEN, STAND);
const ZERO = () => Array.from({ length: N }, () => 0);

export const createBearing = (): Bearing => ({
  ...{ v: [...STOOD], left: ZERO(), since: Infinity, open: Infinity, hard: 0, stun: 0 },
  ...{ n: 0, run: 0, feet: 0, at: [0, 0, 0], q: [0, 0, 0, 1], grip: 0, roll: 0 },
  ...{ own: createOwn(), fades: BROKEN },
  ...{ collar: [0, 0, 0, 0], neck: [0, 0, 0, 1] as Quat, owed: Infinity, share: SHARE.neck },
});

/** Where a blow is: -1 as it starts, 0 as it strikes, 1 back in his guard. */
export const phaseOf = (a: Attack): number =>
  a.at < a.strike ? a.at / a.strike - 1 : (a.at - a.strike) / (1 - a.strike);

/** The carry `t` seconds into his clock: his guard or the run's, breathing, never still. */
const carry = (b: Bearing, seed: number, t: number, phase: number): void => {
  const { v } = b;
  const on = dwell(t, seed + 7, SHIFT.every, SHIFT.go);
  const breath = Math.sin(TAU * (BREATH.hz * t + 0.17 * drift(t, seed + 8, 0.29)));
  for (let j = 0; j < N; j++) {
    const [by, hz] = LIFE[PART_OF[j]] ?? [0, 1];
    v[j] =
      STOOD[j] +
      (RAN[j] - STOOD[j]) * b.run +
      (by && by * drift(t, seed + 20 + 3 * j, hz * (1 + 0.23 * (j % 5))));
  }
  const still = 1 - b.run;
  v[AT.hips] += still * SHIFT.by * on;
  v[AT.hips + 2] -= still * SHIFT.back * on;
  v[AT.pelvis] -= still * SHIFT.turn * on;
  v[AT.pelvis + 2] -= still * SHIFT.tip * on;
  v[AT.spine + 2] += 0.6 * still * SHIFT.tip * on;
  for (const [i, foot] of [AT.left, AT.right].entries()) {
    v[foot + 3] += TREAD.nose * drift(t, seed + 61 + i, 0.6 * TREAD.hz);
    v[foot + 4] += TREAD.heel * drift(t, seed + 71 + i, TREAD.hz * (1 + 0.23 * i));
  }
  b.share = SHARE.neck + SHARE.by * drift(t, seed + 95, SHARE.hz);
  b.collar = [0, 1].flatMap(i => [
    COLLAR.breath * breath + COLLAR.own * drift(t, seed + 81 + i, COLLAR.hz),
    COLLAR.own * drift(t, seed + 85 + i, 0.8 * COLLAR.hz),
  ]);
  v[AT.spine + 1] -= BREATH.spine * breath;
  v[AT.chest + 1] -= BREATH.chest * breath;
  v[AT.at + 1] += BREATH.lift * breath;
  for (const [part, i, by, times, late] of STEPS) {
    // No two steps alike.
    const k = by * (1 + 0.25 * drift(t, seed + 90 + i, 1.7));
    v[AT[part] + i] += b.run * k * Math.cos(TAU * times * (phase - late));
  }
};

/** The blow `a`, his `n`th, over the carry. */
const strike = (v: number[], a: Attack, seed: number): void => {
  const u = phaseOf(a);
  const track = BLOWS[a.kind as keyof typeof BLOWS];
  // Nothing is late at either end, nor another at the strike.
  const free = Math.min(1, 4 * (1 - Math.abs(u)));
  const vary = Math.sin(Math.PI * u) ** 2;
  for (let j = 0; j < N; j++) {
    const part = PART_OF[j];
    v[j] +=
      along(track, j, u - free * LATE[part]) +
      vary * (VARIED[part] ?? 0) * drift(0.4 + 0.9 * u, seed + 300 + 5 * j, 1);
  }
};

/** What `b` lays over the carry this frame. */
const over = (b: Bearing, seed: number): number[] => {
  const v = ZERO();
  if (b.blow && isSpecial(b.blow)) {
    chief.layOn!(v, b.blow);
  } else if (b.blow) {
    strike(v, b.blow, seed + 131 * b.n);
  } else if (b.act) {
    v.forEach((_, j) => (v[j] = along(b.act!.track, j, b.act!.at - 0.8 * LATE[PART_OF[j]])));
  }
  if (b.open < 1) {
    // From where he is: his hips go first, and would be 9 degrees round at once.
    const late = 0.8 * clamp(b.open / LEADS);
    v.forEach((_, j) => (v[j] += b.hard * along(OPENED, j, b.open - late * LATE[PART_OF[j]])));
  }
  return v;
};

/** The halberd of `r`, now `p`, on `dt` seconds. */
export const bear = (r: Runner, p: PlayerState, dt: number, world?: World): void => {
  if (!p.halberd && !r.bearing) {
    return;
  }
  const b = (r.bearing ??= createBearing());
  if (!poled(p)) {
    // Out of his hands as he goes down: it falls by him.
    if (b.was) {
      b.loose ??= letGo(b, r, p);
    }
    if (b.loose) {
      fallOn(b.loose, r.s, dt, p, world);
    }
    return;
  }
  b.loose = undefined;
  b.owed += dt;
  const speed = Math.hypot(p.vx, p.vz);
  const k = 1 - Math.exp(-SETTLES * dt);
  // Thrown back, he is not on a run: only his feet are the gait's.
  const running = p.stun || p.swing || isSpecial(r.pole) ? 0 : ease(speed / PACED.run);
  b.run += (running - b.run) * k;
  b.feet += (clamp(speed / PACED.feet) - b.feet) * (1 - Math.exp(-4 * SETTLES * dt));
  const was = b.blow;
  const thrown = p.stun > b.stun;
  const part = partOf(p.id);
  b.stun = p.stun;
  [b.since, b.open] = [b.since + dt, b.open + dt];
  if (
    (b.act && !part) ||
    (was && !r.pole && phaseOf(was) < 0.9) ||
    thrown ||
    (r.pole && was?.kind !== r.pole.kind) ||
    (part?.lays && !b.act)
  ) {
    // Broken off, he goes on from where he was.
    const last = over(b, p.id);
    b.left = b.left.map((v, j) => last[j] + v * (1 - ease((b.since - dt) / b.fades)));
    b.fades = part?.lays ? TAKEN : thrown && isSpecial(was) ? KNOCKED : BROKEN;
    b.since = 0;
    b.open = thrown ? 0 : b.open;
    b.hard = thrown ? (was ? 1 : SHOCKED) : b.hard;
  }
  b.blow = r.pole;
  if (part || b.act) {
    b.act = part && { track: part.track, at: part.at };
    [r.watch, r.acted] = [part?.watch, part?.acted];
  }
  b.n += +(!!r.pole && !was);
  carry(b, 40 + 17 * p.id, r.t, r.gait.phase);
  const lays = over(b, p.id);
  const rest = 1 - ease(b.since / b.fades);
  for (let j = 0; j < N; j++) {
    b.v[j] += lays[j] + b.left[j] * rest;
  }
  // Nothing for all but him.
  chief.ownOn?.(b.own, b.v, b.collar, b.blow, p, r.t, dt, !!part?.lays);
  if (part?.lays) {
    part.lays(b.own, b.v, b.collar, r.t);
  } else {
    b.own.square = b.own.stick = b.own.kneel = 0;
  }
};
