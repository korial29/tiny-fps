// The pure half of the tactics' monkey test (scripts/perf/monkey-rts.mjs, `--monkey --game tactics`;
// the user, 2026-12-23): the seeded plan of what the commander does through the page's mouse and
// keys. It shares the FPS monkey's generator, step lengths and drop detector (perf-monkey-plan.ts).
// No DOM, no game: monkey.test.mjs runs it as it is.
import { GOAL_SECS, STEP_SECS, rngOf } from './perf-monkey-plan';

/** What a stretch of the run looks at: the densest fight, the map from high up, or a direction. */
export type RtsGoal = 'fight' | 'high' | 'roam';
/**
 * The commander's acts: `pan` (the arrows toward the goal), `edge` (the cursor held on a window
 * edge), `zoom` (the wheel), `turn` (Q or E, or a right drag), `select` (a click on a squad, a digit
 * key), `box` (a left drag over the fight), `move` and `attack` (a right click), `order` (H, S, C,
 * F, V, X, G), `buy` (Shift with a digit: the sidebar's loading up), `hero` (Tab into the hero's
 * eyes, a few seconds of play, Tab back).
 */
export const RTS_ACTS = [
  'pan',
  'edge',
  'zoom',
  'turn',
  'select',
  'box',
  'move',
  'attack',
  'order',
  'buy',
  'hero',
] as const;
export type RtsAct = (typeof RTS_ACTS)[number];

export interface RtsStep {
  i: number;
  /** Seconds since the run began. */
  t: number;
  dur: number;
  goal: RtsGoal;
  act: RtsAct;
  /** Its own random numbers in [0, 1): sides, distances, which key. */
  r: [number, number, number, number];
}

const WEIGHTS: Record<RtsAct, number> = {
  pan: 3,
  edge: 1,
  zoom: 2,
  turn: 1,
  select: 2,
  box: 2,
  move: 3,
  attack: 2,
  order: 1.5,
  buy: 0.5,
  // Never drawn: placed by HERO_EVERY.
  hero: 0,
};

/**
 * Seconds from one `hero` step to the next (the first counted from the run's start), and how long
 * one lasts: at least and at most. Placed, not drawn, so that any play of 90 s switches views twice
 * (2026-12-24: a drawn act never came in 3 minutes); never by the play's length, so a replay
 * of a part of it has the same steps.
 */
export const HERO_EVERY = [25, 40] as const;
export const HERO_SECS = [5, 8] as const;
/**
 * Seconds from one placed `buy` to the next, beside those drawn: the match starts with one squad,
 * and a seed that drew none lost it and played 2 minutes of an empty map, no hero left (2026-12-24).
 */
export const BUY_EVERY = [10, 18] as const;

const pick = (u: number): RtsAct => {
  let x = u * RTS_ACTS.reduce((s, a) => s + WEIGHTS[a], 0);
  for (const a of RTS_ACTS) {
    x -= WEIGHTS[a];
    if (x < 0) {
      return a;
    }
  }
  return RTS_ACTS[RTS_ACTS.length - 1];
};

/** The plan of a run of `secs` seconds from `seed`: the same seed, the same steps. */
export const rtsPlan = (seed: number, secs: number): RtsStep[] => {
  const rnd = rngOf(seed);
  const steps: RtsStep[] = [];
  const between = ([a, b]: readonly [number, number]) => a + rnd() * (b - a);
  let t = 0;
  let hero = between(HERO_EVERY);
  let buy = 0;
  while (t < secs) {
    const goal = (['fight', 'fight', 'high', 'roam'] as const)[Math.floor(rnd() * 4)];
    const end = t + GOAL_SECS[0] + rnd() * (GOAL_SECS[1] - GOAL_SECS[0]);
    while (t < end && t < secs) {
      const eyes = t >= hero;
      const dur = between(eyes ? HERO_SECS : STEP_SECS);
      const act = eyes ? 'hero' : t >= buy ? 'buy' : pick(rnd());
      if (eyes) {
        hero = t + between(HERO_EVERY);
      } else if (act === 'buy') {
        buy = t + between(BUY_EVERY);
      }
      steps.push({ i: steps.length, t, dur, goal, act, r: [rnd(), rnd(), rnd(), rnd()] });
      t += dur;
    }
  }
  return steps;
};
