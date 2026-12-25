// What the Jarl's acts are posed from (scenes.ts), and what they share: a way through stances that
// lifts the feet it moves, and his breath.
import { alive } from '../../dictator/acts/moment';
import { ease } from '../../shape/ease';
import { plus, through } from '../../dictator/acts/body';
import { drift, panting, shake } from '../../dictator/acts/life';
import type { Stance } from './body';

/** A moment of an act. */
export interface Moment {
  /** Seconds since it started, and until it ends (Infinity: nobody said). */
  t: number;
  left: number;
  /** Seconds the act before still had as this one was told: its clock and the host's do not agree to the frame. */
  early: number;
  /** The seconds it was told to have, first told. */
  began: number;
  /** His own clock: what his small motions run on. */
  T: number;
  /** The act before it (ACT, or EXECUTION), and its PHASE. */
  after: number;
  phase: number;
  /** How he is armed (ARMS), and how he stands so. */
  arms: number;
  stand: Stance;
  /** The sweep goes the other way. */
  back: boolean;
  /** RISE out of an execution: thrown down first. */
  felled: boolean;
  /** Seconds since his feet are on the floor again, out of a leap; 0 in the air. */
  down: number;
  /** How far his axe is from him, metres, on its way back; Infinity else. */
  axe: number;
  /** The execution's ticks, and whether by the fists. */
  e: number;
  fist: boolean;
}
export type Scene = (m: Moment) => Stance;

/** The scenes beside the acts' (ACT): executed, dead. */
export const [EXECUTION, DEAD] = [-1, -2];

/** Seconds in an act of `long` seconds, by its end when that is told: its blow is at a tick of it. */
export const into = (m: Moment, long: number): number =>
  Number.isFinite(m.left) ? Math.max(0, long - m.left) : m.t;

/** What is left of `m.early`: a blow that goes on from one act into the next takes it back over its first moments. */
export const carried = (m: Moment): number => m.early * Math.exp(-m.t / 0.05);

/** into() an act of `long` seconds that goes on from the one before, from the very moment that one was left at. */
export const onward = (m: Moment, long: number): number =>
  Number.isFinite(m.left)
    ? long - m.left - (m.early + long - m.began) * Math.exp(-m.t / 0.05)
    : m.t - carried(m);

/** How far a foot comes up on its way from `a` to `b`, `w` of the way: only if both are on the floor. */
export const stepped = (a: number[], b: number[], w: number): number => {
  const far = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const low = Math.max(a[1], b[1]) < 0.2 && a[7] + b[7] < 0.1;
  return low && far > 0.04 ? Math.min(0.15, 0.32 * far) * Math.sin(Math.PI * w) ** 1.5 : 0;
};

/** The leg `a`, its knee on the floor, on its way to `b`, `u` of the way: the knee off its spot first, then the foot under him and up. */
export const unknelt = (a: number[], b: number[], u: number): number[] => {
  const w = ease((u - 0.16) / 0.84);
  const o = a.map((v, i) => v + (b[i] - v) * w);
  o[7] = a[7] * (1 - ease(u / 0.2)) + b[7] * w;
  o[1] += 0.13 * Math.sin(Math.PI * w) ** 1.5;
  return o;
};

/** through() the stances `keys`, the feet it moves off the floor on their way, the trunk and the arms after the hips by `lag`, his left hand by `left`: a little late on the right one, unless one haft is in both. */
export const course = (
  keys: [number, Stance][],
  t: number,
  lag = 0,
  left = keys.some(([, s]) => s.grip[0] > 0.5) ? 0 : lag * 2,
): Stance => {
  const b = through(keys, t, {
    pelvis: lag * 1.1,
    spine: lag * 0.3,
    chest: lag * 2,
    neck: lag * 2.6,
    head: lag * 4.6,
    clavR: lag * 0.9,
    clavL: lag * 1.2,
    armL: left,
  });
  const n = Math.max(
    1,
    keys.findIndex(([at]) => at >= t),
  );
  const [a, c] = [keys[n - 1], keys[n]];
  const w = ease((t - a[0]) / (c[0] - a[0]));
  for (const leg of ['legL', 'legR'] as const) {
    const up = stepped(a[1][leg], c[1][leg], w);
    if (up) {
      b[leg] = b[leg].slice();
      b[leg][1] += up;
    }
  }
  return b;
};

/** `b` breathing hard, `k` of a man out of breath, `rate` a second: the belly, the chest, the shoulders, the head last. */
export const winded = (b: Stance, T: number, k: number, rate = 1.05): Stance => {
  const at = (late: number) => k * panting(T - late, rate);
  const free = 1 - b.axe[0];
  return plus(b, {
    hips: [0.012 * k * drift(T, 101, 0.6), 0.014 * at(0.1), 0],
    pelvis: [-0.025 * at(0), 0, 0.02 * k * drift(T, 102, 0.5)],
    spine: [-0.05 * at(0.05), 0, 0],
    chest: [-0.085 * at(0.1), 0.03 * k * drift(T, 103, 0.7), 0],
    neck: [0.05 * at(0.2), 0, 0],
    head: [0.07 * at(0.26), 0.05 * k * drift(T, 104, 0.8), 0.03 * k * drift(T, 105, 0.6)],
    clavL: [0.085 * at(0.14), 0.05 * at(0.2)],
    clavR: [0.07 * at(0.1), 0.04 * at(0.17)],
    armL: [0, 0.022 * at(0.22) * (1 - b.grip[0]), 0.012 * at(0.3)],
    armR: [0, 0.018 * at(0.18) * free, 0.01 * at(0.26) * free],
  });
};

/** `b` straining, `k` of it: a shake through the trunk, the head and the arms. */
export const strained = (b: Stance, T: number, k: number): Stance => {
  const S = (c: number, by: number) => by * k * shake(T, c);
  return plus(b, {
    spine: [S(4, 0.008), 0, S(5, 0.006)],
    chest: [S(6, 0.012), S(7, 0.012), S(8, 0.008)],
    neck: [S(9, 0.012), 0, 0],
    head: [S(10, 0.018), S(11, 0.016), 0],
    clavL: [S(12, 0.02), 0],
    clavR: [S(13, 0.02), 0],
    armL: [S(14, 0.009), S(15, 0.01), S(16, 0.008)],
    armR: [S(17, 0.009), S(18, 0.01), S(19, 0.008)],
  });
};

/** The fine life of every joint of his, whatever he is at: the trunk's (dictator/acts/moment.ts), his toes in his boots, his wrists. */
export const living = (b: Stance, T: number): Stance => {
  const n = (c: number, by: number, rate: number) => by * drift(T, c, rate);
  // A toe grips now and then, each foot its own; a wrist gives.
  const toe = (c: number) => 0.08 * Math.max(0, drift(T, c, 0.9)) + n(c + 1, 0.05, 2.1);
  return plus(alive(b, T, 0.8), {
    legR: [0, 0, 0, 0.05 * drift(T, 183, 0.5), 0, 0, 0, 0, 0, toe(180)],
    legL: [0, 0, 0, 0.05 * drift(T, 186, 0.43), 0, 0, 0, 0, 0, toe(184)],
    armR: [
      0,
      0,
      0,
      0,
      0,
      n(187, 0.08, 0.6),
      0,
      n(188, 0.06, 1.7),
      n(189, 0.06, 1.2),
      0,
      0,
      n(190, 0.08, 0.6),
      0,
    ],
    armL: [
      0,
      0,
      0,
      0,
      0,
      n(191, 0.08, 0.5),
      0,
      n(192, 0.06, 1.5),
      n(193, 0.06, 1.1),
      0,
      0,
      n(194, 0.08, 0.7),
      0,
    ],
  });
};
