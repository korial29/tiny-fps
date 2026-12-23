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
 * F, V, X, G), `buy` (R, Shift with a digit: the sidebar's loading up).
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
};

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
  let t = 0;
  while (t < secs) {
    const goal = (['fight', 'fight', 'high', 'roam'] as const)[Math.floor(rnd() * 4)];
    const end = t + GOAL_SECS[0] + rnd() * (GOAL_SECS[1] - GOAL_SECS[0]);
    while (t < end && t < secs) {
      const dur = STEP_SECS[0] + rnd() * (STEP_SECS[1] - STEP_SECS[0]);
      const act = pick(rnd());
      steps.push({ i: steps.length, t, dur, goal, act, r: [rnd(), rnd(), rnd(), rnd()] });
      t += dur;
    }
  }
  return steps;
};

/**
 * The requisition screen's keys before Deploy: 0 to 3 squads added (the digits of the kinds), drawn
 * from the seed apart from the plan's, so that the plan does not change with it.
 */
export const requisitionKeys = (seed: number): string[] => {
  const rnd = rngOf(seed ^ 0xb017);
  return Array.from({ length: Math.floor(rnd() * 4) }, () => `Digit${1 + Math.floor(rnd() * 4)}`);
};
