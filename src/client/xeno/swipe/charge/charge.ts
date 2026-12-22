// The play head of a charged claw swipe (data.ts): what of the host's state it follows, held, let go
// or dropped. Shared by the own view (view.ts) and the third person (body.ts).
import { swingOf } from '../../../../shared/blade';
import { BLOW, PUNCHES, TAILS } from '../../../../shared/constants/health';
import { TICK_HZ } from '../../../../shared/constants/core';
import { noise } from '../../../../shared/maths/noise';
import { TAU } from '../../../../shared/physics';
import type { PlayerState } from '../../../../shared/types';
import { ease, span } from '../../../shape/ease';
import {
  CHARGE_FULL,
  CHARGE_SEED,
  COIL_FROM,
  COIL_IN,
  COIL_RATE,
  DROP_RATE,
  FOLD_FROM,
  FOLD_IN,
  FOLD_LEAST,
  FULL_IN,
  LEAD,
  SWAY_HZ,
  TREMBLE_FROM,
  TREMBLE_FULL,
  TREMBLE_HZ,
  TREMBLE_MIX,
  TREMBLE_WANDER,
  TREMBLE_WANDER_HZ,
  THROW_BACK,
  THROW_END,
  THROW_IN,
  THROW_LAG,
  TOP,
} from './data';

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** A tap's strike, seconds into its stroke: the host's. */
const TAPPED_BY = PUNCHES[BLOW.CLAW_R].strike / TICK_HZ;

/** What a stroke's charge is at: a plain swipe, FIRE held, let go too soon (a tap), dropped, let go charged. */
export const STAGE = { PLAIN: 0, HELD: 1, TAPPED: 2, DROPPED: 3, LOOSED: 4 } as const;

export interface Charge {
  stage: number;
  /** The seconds held, up to CHARGE_FULL, and those since it was full. */
  held: number;
  full: number;
  /** How far drawn back past the wind-up, 0 to 1, and its speed: a spring's. */
  coil: number;
  coilV: number;
  /** How much of the held pose is left once dropped, 1 to 0, and its speed. */
  share: number;
  shareV: number;
  /** The seconds since it was let go charged. */
  loose: number;
}

export const createCharge = (): Charge => clear({} as Charge);

/** Back to a plain swipe's, in place. */
export const clear = (c: Charge): Charge => {
  c.stage = STAGE.PLAIN;
  c.held = c.full = c.coil = c.coilV = c.shareV = 0;
  c.share = 1;
  c.loose = Infinity;
  return c;
};

/** Whether FIRE is held on the claw swing `p` is in, from its start: it charges at the wind-up's top. */
export const holding = (p: PlayerState): boolean => !p.heavy && (p.charge ?? 0) > 0;

/** The charge's share, 0 to 1. */
export const powerOf = (c: Charge): number => c.held / CHARGE_FULL;
/** How far into its jerk at a full charge, 0 to 1. */
export const fullOf = (c: Charge): number => ease(c.full / FULL_IN);

/** The charge moved on by `dt` while held, by the host's ticks: smooth between them, however few come. */
export const holdOn = (c: Charge, p: PlayerState, dt: number) => {
  c.stage = STAGE.HELD;
  const q = p.charge! / TICK_HZ;
  c.held = Math.min(Math.max(c.held + dt, q), q + LEAD, CHARGE_FULL);
  c.full += c.held >= CHARGE_FULL ? dt : 0;
  const to = ease(span(c.held, COIL_FROM, COIL_IN));
  // Solved, not stepped: the same whatever the frame rate, and never past its end.
  const [d, e] = [c.coil - to, Math.exp(-COIL_RATE * dt)];
  const v = c.coilV + COIL_RATE * d;
  c.coil = to + (d + v * dt) * e;
  c.coilV = (c.coilV - COIL_RATE * v * dt) * e;
};

/** A dropped charge's pose let go of over `dt`; true once none is left. */
export const dropOn = (c: Charge, dt: number): boolean => {
  c.stage = STAGE.DROPPED;
  const e = Math.exp(-DROP_RATE * dt);
  const v = c.shareV + DROP_RATE * c.share;
  c.share = (c.share + v * dt) * e;
  c.shareV = (c.shareV - DROP_RATE * v * dt) * e;
  return c.share < 0.002;
};

/** The charged release moved on by `dt`, never more than a tick ahead of the host's nor behind. */
export const looseOn = (c: Charge, p: PlayerState, dt: number) => {
  const at = (swingOf(p, TAILS).ticks - p.swing!) / TICK_HZ;
  if (c.stage != STAGE.LOOSED) {
    c.stage = STAGE.LOOSED;
    c.held = Math.min(p.charge! / TICK_HZ, CHARGE_FULL);
    c.loose = at;
  } else {
    c.loose = Math.min(Math.max(c.loose + dt, at), at + 1 / TICK_HZ);
  }
};

/** How far the other arm is folded over the chest, 0 to 1, the stroke `t` seconds in. */
export const folded = (c: Charge, t: number): number => {
  if (c.stage === STAGE.PLAIN) {
    return 0;
  }
  const w = ease(span(c.held, FOLD_FROM, FOLD_IN)) * lerp(FOLD_LEAST, 1, powerOf(c)) * c.share;
  return c.stage === STAGE.TAPPED
    ? w * (1 - ease(span(t, TOP, TAPPED_BY)))
    : c.stage === STAGE.LOOSED
      ? w * (1 - ease(span(c.loose, THROW_LAG, THROW_IN)))
      : w;
};

/** How far it is thrown back behind the blow, 0 to 1. */
export const thrownBack = (c: Charge): number => {
  if (c.stage !== STAGE.LOOSED) {
    return 0;
  }
  const k = powerOf(c);
  const [back, end] = [lerp(THROW_BACK[0], THROW_BACK[1], k), lerp(THROW_END[0], THROW_END[1], k)];
  const w = ease(span(c.held, FOLD_FROM, FOLD_IN)) * lerp(FOLD_LEAST, 1, k);
  return w * ease(span(c.loose, THROW_LAG, THROW_IN)) * (1 - ease(span(c.loose, back, end)));
};

/** The tremble of channel `ch` at `t` seconds, about -1 to 1: smooth, no two alike. */
export const tremble = (t: number, ch: number): number => {
  let v = 0;
  for (let i = 0; i < TREMBLE_HZ.length; i++) {
    v +=
      TREMBLE_MIX[i] *
      Math.sin(TAU * TREMBLE_HZ[i] * (1 + 0.013 * ch) * t + 2.4 * ch + 1.7 * i * (ch + 1));
  }
  return v * (1 + TREMBLE_WANDER * (2 * noise(t * TREMBLE_WANDER_HZ, ch * 11.3, CHARGE_SEED) - 1));
};

/** The slow sway of channel `ch` at `t` seconds, -1 to 1. */
export const sway = (t: number, ch: number): number =>
  0.6 * Math.sin(TAU * SWAY_HZ[0] * t + 1.9 * ch) +
  0.4 * Math.sin(TAU * SWAY_HZ[1] * t + 3.1 * ch + 1);

/** How strongly the held charge trembles: more as it fills, most once full; as far as it is coiled. */
export const strain = (c: Charge): number => {
  const k = powerOf(c);
  const most = 1 + (TREMBLE_FULL - 1) * fullOf(c);
  return c.coil * (TREMBLE_FROM + (1 - TREMBLE_FROM) * k * k) * most;
};
