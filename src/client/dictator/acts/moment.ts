// What the Dictator's acts are posed from, and the fine life they all have.
import { plus } from './body';
import type { Body, Frame, Parts } from './body';
import { drift } from './life';

/** What an act is posed from. */
export interface Moment {
  /** Seconds since it started, and until it ends (Infinity: nobody said). */
  t: number;
  left: number;
  /** He stands so: the gait's feet and hips, before it and after it. */
  stand: Body;
  /** His katana in his hand. */
  blade: boolean;
  /** Any other weapon in it. */
  armed: boolean;
  /** RISE out of an execution: thrown down first. */
  felled: boolean;
  /** The execution's ticks (EXEC.TICKS at its end), and whether by the fists. */
  e: number;
  fist: boolean;
  /** Seconds he has fallen out of the air since it started (up to `t` while he still does), 0 on the floor. */
  fell: number;
  /** The act before it (ACT). */
  after: number;
  /** When volleys were told and when some fell, on `t`'s clock: the last few of each (CAST). */
  told: readonly number[];
  bolts: readonly number[];
  /** He is in his last phase, in his shell of stones or out of it. */
  shelled: boolean;
  /** The bursts he throws from it, on `t`'s clock. */
  throws: readonly Gesture[];
}

/** A burst he throws: when it was told, its kind (BURST), its bearing off his look (to his left), the way its balls curl, how many came before it. */
export interface Gesture {
  at: number;
  kind: number;
  off: number;
  way: number;
  n: number;
}

/** The execution's scene, beside the acts' (ACT). */
export const EXECUTION = -1;

/** The fine life every stance has: each joint's own slow drift, `k` of it. */
export const alive = <B extends Frame & Parts<B>>(b: B, t: number, k = 1): B => {
  const n = (c: number, by: number, rate?: number) => k * by * drift(t, c, rate);
  const life: Partial<Body> = {
    hips: [n(1, 0.008), 0, n(2, 0.008)],
    pelvis: [n(3, 0.02), n(4, 0.03), n(5, 0.015)],
    spine: [n(6, 0.02), n(7, 0.025), n(8, 0.02)],
    chest: [n(9, 0.02), n(10, 0.03), n(11, 0.02)],
    neck: [n(12, 0.03, 1.7), n(13, 0.04, 1.5), n(14, 0.03, 1.6)],
    head: [n(15, 0.035, 2.1), n(16, 0.05, 1.8), n(17, 0.03, 2)],
    clavL: [n(18, 0.03), n(19, 0.03)],
    clavR: [n(20, 0.03), n(21, 0.03)],
    legL: [
      0,
      0,
      0,
      0,
      0,
      0,
      n(22, 0.02, 1.9) * (b.legL[7] > 0.5 ? 1 : 0),
      0,
      n(23, 0.02),
      n(24, 0.05, 1.1),
    ],
    legR: [0, 0, 0, 0, 0, 0, n(25, 0.03, 1.4), 0, n(26, 0.03), n(27, 0.06, 1.3)],
  };
  return plus(b, life as Partial<Parts<B>>);
};
