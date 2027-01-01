// A boss bitten by a xeno (docs/BOSS.md; the user, 2027-01-01: the bosses did not react to it): what the bite
// does to him, tick by tick, and how much each part of him gives to it. He stays in his stunned act, on his knees;
// this is laid over it, by numbers of each boss's own (Takes). Pure, no DOM.
import type { PlayerState } from '../../../shared/types';
import { drift, ring, swell } from '../../xeno/feast/flex';
import { pull, shove } from '../../xeno/feast/wrestle';
import { ease, span } from '../../shape/ease';
import { ARMS, FIGHTS, FREED, JOLT, LANDS, TEETH, TIRES, TORN, TURNS, WEIGHS } from './data';

/** The bite he is in: its ticks, its seed (fateOf()), and how much of it is on him, 0 to 1. */
export interface Bite {
  e: number;
  v: number;
  w: number;
}
export const unbitten = (): Bite => ({ e: 0, v: 0, w: 0 });

/** What a runner knows of the glory kill he is in (soldier/types.ts Runner), for a boss. */
export interface Bitten {
  maul?: number;
  fate?: number;
}

/** Whether `p` is held by a xeno that eats him: its lock is no execution (PlayerState.exec). */
export const held = (p: PlayerState, by: Bitten): boolean =>
  !!p.lock && !p.exec && !p.down && by.maul !== undefined;

/** `b` `dt` seconds on: in the teeth, or let go of. */
export const biteOn = (b: Bite, p: PlayerState, by: Bitten, dt: number): boolean => {
  const on = held(p, by);
  if (on) {
    [b.e, b.v, b.w] = [by.maul!, by.fate ?? 0, 1];
  } else {
    b.w = Math.max(0, b.w - dt / FREED);
  }
  return on;
};

/** How far he has turned to it, 0 to 1. */
export const facing = (e: number): number => ease(span(e, TURNS[0], TURNS[1]));

/** What he feels of it. */
const FORCES = [
  // Its landing: back at 1, then forth. Its weight, 0 to 1.
  'land',
  'weight',
  // Its pulls: to his left (under 0: his right), down on it, and the jerk as each comes and goes.
  'side',
  'down',
  'jolt',
  // His shoves up against it, and his writhing under it, a slow noise of each channel's own.
  'push',
  'fight',
  // His strength going, its teeth in him, and out of him.
  'weak',
  'teeth',
  'torn',
  // His left arm on it, his right one.
  'left',
  'right',
] as const;
type Force = (typeof FORCES)[number];
/** What a channel gives to each, in its own unit. */
export type Gives = Partial<Record<Force, number>>;
/** A part of him: how many ticks after his pelvis it gives, and each of its channels; `holds`: a machine's, which moves on every so many ticks. */
export interface Part<K extends string> {
  late: number;
  holds?: number;
  by: Partial<Record<K, Gives>>;
}
export type Takes<K extends string> = readonly Part<K>[];

/** How much an arm is on it, the left's `sd` -1. */
const grasp = (e: number, sd: number): number => {
  const [a, b, c, d] = ARMS.on;
  const [on, off] = [(1 + sd) * 0.5 * ARMS.apart, (1 - sd) * 0.5 * ARMS.apart];
  return swell(e, a + on, b + on, c + off, d + off);
};

/** The forces at the tick `e` of the bite of seed `v`, in `f`. */
const feel = (f: Record<Force, number>, e: number, v: number): void => {
  const [side, down] = pull(e, v);
  f.land = 1.7 * ring(e, LANDS.at, LANDS.over, LANDS.beats);
  f.weight = loaded({ e, v, w: 1 });
  f.side = side;
  f.down = down;
  f.jolt = down - pull(e - JOLT, v)[1];
  f.push = shove(e, v);
  f.fight = swell(e, ...FIGHTS);
  f.weak = ease(span(e, TIRES[0], TIRES[1]));
  f.teeth = ease(span(e, TEETH[0], TEETH[1]));
  f.torn = ease(span(e, TORN[0], TORN[1]));
  f.left = grasp(e, -1);
  f.right = grasp(e, 1);
};

/** How much of its weight is on him. */
export const loaded = ({ e, w }: Bite): number => w * ease(span(e, WEIGHS[0], WEIGHS[1]));

/** What his arms and his muscles are at in the bite: how much each hand is on it, how hard he fights. */
export const grips = ({ e, v, w }: Bite) => ({
  left: w * grasp(e, -1),
  right: w * grasp(e, 1),
  fights: w * swell(e, ...FIGHTS) * (0.45 + 0.55 * Math.min(1, shove(e, v) + pull(e, v)[1])),
});

/** His cry: at its landing, at each pull, as he is torn. */
export const cries = ({ e, v, w }: Bite): number =>
  w *
  Math.min(
    1,
    Math.max(0, 1.7 * ring(e, LANDS.at, LANDS.over, LANDS.beats)) +
      pull(e - 2, v)[1] * swell(e, ...FIGHTS) +
      swell(e, TEETH[0], TEETH[1], TORN[1], TORN[1] + 6),
  );

/** What `takes` makes of a bite: each channel's share, the same object every time. */
export const taking = <K extends string>(takes: Takes<K>) => {
  const f = Object.fromEntries(FORCES.map(k => [k, 0])) as Record<Force, number>;
  const out: Partial<Record<K, number>> = {};
  // Flat, once: nothing is built a frame.
  let seed = 200;
  const parts = takes.map(({ late, holds = 0, by }) => ({
    late,
    holds,
    rows: (Object.entries(by) as [K, Gives][]).map(([key, gives]) => ({
      key,
      seed: seed++,
      gives: Object.entries(gives) as [Force, number][],
    })),
  }));
  return ({ e, v, w }: Bite): Partial<Record<K, number>> => {
    for (const { late, holds, rows } of parts) {
      const own = e - late;
      const at = holds ? Math.floor(own / holds) * holds : own;
      feel(f, at, v);
      for (const { key, seed: n, gives } of rows) {
        let sum = 0;
        for (const [force, by] of gives) {
          sum += by * f[force] * (force === 'fight' ? 1.5 * drift(at, v, n) : 1);
        }
        out[key] = w * sum;
      }
    }
    return out;
  };
};
