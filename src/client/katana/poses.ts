import { clamp } from './maths';

/**
 * The cuts. Each is keys of [share of the swing, grip x, y, z, blade direction x, y, z] in the
 * camera’s space (right, up, forward), the guard first and last: a wind-up, the strike at its tick
 * (every cut passes the middle of the view there) and a follow-through, with the hands taking the
 * slope between their neighbours’ keys (fastest through the strike). The right hand holds the
 * grip, the left BEHIND it. In the guard the hands sit at the bottom of the view and the blade rises
 * ahead, leaning forward and to the left, so the view shows more blade than hands.
 */
/** The most the katana tips down with the look, radians: looking further down, it stays in the guard, upright before the body. */
export const BOW = 0.3;
/** The guard as the arms hold it: the hands low, the blade near upright. */
export const GUARD = [0.06, -0.25, 0.42, 0.14, 0.82, 0.55];
/**
 * The saber lock's hold, like GUARD: the hands up before the chest and the blade rising ahead,
 * leaning to the left, so that it crosses the foe's, which leans to his own left.
 */
export const LOCK = [0.03, -0.22, 0.45, -0.32, 0.8, 0.5];
/** The lock's hold shaking with the clock `t` (s), the hands out by `push` (0 to 1) of 6 cm: a press drives the blade on. */
export const locked = (t: number, push = 0): number[] => [
  LOCK[0] + 0.004 * Math.sin(t * 37),
  LOCK[1] + 0.004 * Math.sin(t * 43 + 1),
  LOCK[2] + 0.06 * push,
  ...LOCK.slice(3),
];
/**
 * The parry (the user, 2026-11-16), in the own view: the katana across the whole view, from its
 * bottom right corner to its top left, its edge to the shot. The grip is asked for past the arms'
 * reach on the right: clasp() keeps the wrists straight and pulls the fists in to the bottom middle,
 * the hilt toward the corner.
 */
export const DEFLECT = [0.8, -0.28, 0.42, -0.72, 0.58, 0.36];
/**
 * The runner's parry, from his eye like CARRY (soldier.ts), low so that it guards him: the hands
 * before the belly and the blade forward and across the trunk to the height of the left shoulder.
 * With the wrists straight (clasp()), a blade turned more across or upright lifts the hands to the
 * chest and the block over it.
 */
export const DEFLECT_LOW = [0.1, -0.6, 0.25, -0.65, 0.3, 0.7];
/** Seconds of a parry: to the block in PARRY_IN, eased back to the hold by PARRY_OUT. */
export const [PARRY_IN, PARRY_OUT] = [0.06, 0.38];
/** How far into DEFLECT a hold is `s` seconds after the blade met a ball (it peaks at PARRY_IN): 0 to 1 and back to 0. */
export const parrying = (s: number) => {
  const v = clamp(s < PARRY_IN ? s / PARRY_IN : (PARRY_OUT - s) / (PARRY_OUT - PARRY_IN));
  return v * v * (3 - 2 * v);
};
/** The grip and blade `k` (as stroke() gives them) taken `e` of the way to the parry `to`, the blade a unit again: a new array. */
export const deflect = (k: number[], e: number, to = DEFLECT): number[] => {
  const g = k.map((v, i) => v + (to[i] - v) * e);
  const n = Math.hypot(g[3], g[4], g[5]) || 1;
  return [g[0], g[1], g[2], g[3] / n, g[4] / n, g[5] / n];
};
