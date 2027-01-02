// The pure half of the perf page's monkey test (scripts/perf/ --monkey; the user, 2026-12-18: "do
// monkey testing and isolate the big frame losses"): the seeded plan of what the own player does, and
// the detector of frame drops. No DOM, no game: perf.test.mjs runs both as they are.

/** A seeded random number generator (mulberry32): the same seed gives the same numbers, in [0, 1). */
export const rngOf = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * What a stretch of the run aims at: `fight` the closest pair of foes (the middle's fights), `high`
 * the highest runner (the high ground), `roam` a direction, `ship` a ship to board and fly (maps
 * with ships: Tranquility).
 */
export type Goal = 'fight' | 'high' | 'roam' | 'ship';
/** On foot. */
export const FOOT_ACTS = [
  'seek',
  'strafe',
  'jump',
  'slide',
  'dash',
  'look',
  'fire',
  'switch',
] as const;
/** At a ship's stick. */
export const SHIP_ACTS = ['fly', 'climb', 'dive', 'turn', 'fire'] as const;
export type Act = (typeof FOOT_ACTS)[number] | (typeof SHIP_ACTS)[number] | 'leave';

/** One step of the plan: an action of 1 to 3 s. */
export interface Step {
  i: number;
  /** Seconds of game time since the run began. */
  t: number;
  dur: number;
  goal: Goal;
  act: Act;
  /** Its own random numbers in [0, 1): turn rates, pitches, sides, the weapon picked. */
  r: [number, number, number, number];
}

/** The weights of the acts: moving toward the goal most, the rest a share each. */
const FOOT_WEIGHTS: Record<(typeof FOOT_ACTS)[number], number> = {
  seek: 4,
  strafe: 2,
  jump: 1.5,
  slide: 1,
  dash: 1,
  look: 1.5,
  fire: 2,
  switch: 1,
};
const SHIP_WEIGHTS: Record<(typeof SHIP_ACTS)[number], number> = {
  fly: 3,
  climb: 2,
  dive: 1,
  turn: 1.5,
  fire: 1.5,
};

const pick = <K extends string>(w: Record<K, number>, u: number): K => {
  const keys = Object.keys(w) as K[];
  let sum = 0;
  for (const k of keys) {
    sum += w[k];
  }
  let x = u * sum;
  for (const k of keys) {
    x -= w[k];
    if (x < 0) {
      return k;
    }
  }
  return keys[keys.length - 1];
};

/** Goals last 8 to 20 s; actions 1 to 3 s (the brief). */
export const GOAL_SECS: [number, number] = [8, 20];
/** A ship goal lasts longer: the walk to the pad, then the flight. */
export const SHIP_SECS: [number, number] = [30, 50];
export const STEP_SECS: [number, number] = [1, 3];

/**
 * The plan of a run of `secs` seconds from `seed`: the same seed, the same steps. A ship goal (when
 * `ships`) is flown with SHIP_ACTS, and its last step leaves the ship; the page boards it first.
 * With `orbit` every goal is a ship's: once aboard, heading() says when it climbs and dives.
 */
export const plan = (seed: number, secs: number, ships: boolean, orbit = false): Step[] => {
  const rnd = rngOf(seed);
  const steps: Step[] = [];
  let t = 0;
  while (t < secs) {
    const u = rnd();
    const goal: Goal =
      ships && (orbit || u < 0.35)
        ? 'ship'
        : (['fight', 'fight', 'high', 'roam'] as const)[Math.floor(rnd() * 4)];
    const [lo, hi] = goal === 'ship' ? SHIP_SECS : GOAL_SECS;
    const end = t + lo + rnd() * (hi - lo);
    while (t < end && t < secs) {
      const dur = STEP_SECS[0] + rnd() * (STEP_SECS[1] - STEP_SECS[0]);
      const last = t + dur >= end;
      const a = rnd();
      const act: Act =
        goal === 'ship' ? (last ? 'leave' : pick(SHIP_WEIGHTS, a)) : pick(FOOT_WEIGHTS, a);
      steps.push({ i: steps.length, t, dur, goal, act, r: [rnd(), rnd(), rnd(), rnd()] });
      t += dur;
    }
  }
  return steps;
};

/** --orbit (the user, 2027-01-02): metres up where the climb ends and where the dive does, and the seconds played up there. */
export const ORBIT_TRIP = { top: 880, low: 200, secs: 12 };
export type Trip = { way: 'up' | 'stay' | 'down'; since: number };
/** The trip between the ground and the orbit, a ship at height `y` at `t` seconds: up, a while there on the plan's own acts, down through the edge of space, up again. */
export const heading = (trip: Trip, y: number, t: number): Trip => {
  if (trip.way === 'up') {
    return y > ORBIT_TRIP.top ? { way: 'stay', since: t } : trip;
  }
  if (trip.way === 'stay') {
    return t - trip.since > ORBIT_TRIP.secs ? { way: 'down', since: t } : trip;
  }
  return y < ORBIT_TRIP.low ? { way: 'up', since: t } : trip;
};

/** The step under way at `t` seconds, from index `from` on (the steps are in time order). */
export const stepAt = (steps: readonly { t: number }[], t: number, from = 0): number => {
  let i = Math.max(0, from);
  while (i + 1 < steps.length && steps[i + 1].t <= t) {
    i++;
  }
  return i;
};

/** The detector's numbers (docs/PERFORMANCE.md, "Monkey testing"). */
export const DROP = {
  /** Frames of the rolling median. */
  WINDOW: 120,
  /** Frames seen before any is judged. */
  WARM: 30,
  /** A spike: a frame over this times the rolling median. */
  RATIO: 2,
  /** A slow frame: over a 60 Hz frame while the median is under it. */
  BUDGET: 16.7,
  /** A burst: BURST_N frames of the last BURST_OF over BURST_RATIO times the median. */
  BURST_N: 3,
  BURST_OF: 10,
  BURST_RATIO: 1.5,
  /**
   * Under vsync (the monkey's default, as players play; the coordinator, 2026-12-18): a long frame
   * is one over CAPPED_RATIO times the median, the refresh interval: two intervals or more (over
   * 25 ms at 60 Hz). A drop of BURST_N such frames or more is a burst.
   */
  CAPPED_RATIO: 1.5,
  /** Long frames closer than this (ms) are one drop. */
  GAP_MS: 500,
  /** The histogram behind the median: bins of BIN ms, the last one holds all above. */
  BIN: 0.25,
  BINS: 800,
} as const;

export type DropKind = 'spike' | 'slow' | 'burst';

/** One drop: a run of long frames. Frame indices are the recording's (Rec). */
export interface Drop {
  id: number;
  kind: DropKind;
  /** The first long frame, the worst one and the last. */
  first: number;
  worst: number;
  last: number;
  /** performance.now() and game seconds at the first long frame, and the plan's step then. */
  at: number;
  t: number;
  step: number;
  /** The worst frame interval, ms, and the rolling median before the drop. */
  ms: number;
  median: number;
  /** Long frames in the drop. */
  long: number;
}

/** The frames still skipped once a screenshot is back, ms: the page catches up. */
const SHOT_SETTLE_MS = 300;

/**
 * Flags frame drops as frames come. Under vsync (`capped`): a frame of two refresh intervals or
 * more (over CAPPED_RATIO times the median), a burst when BURST_N of them make one drop. Uncapped:
 * a frame interval over RATIO times the rolling median (a spike),
 * over BUDGET while the median is under it (slow), or BURST_N of the last BURST_OF over BURST_RATIO
 * times the median (a burst); long frames within GAP_MS make one drop. Allocation-free per frame,
 * it runs in the page beside the game. Frames in a quiet stretch (a screenshot being taken) are
 * skipped.
 */
export class Detector {
  readonly drops: Drop[] = [];
  /** The stretches not judged, [from, to] in performance.now(). */
  readonly quiets: [number, number][] = [];
  #hist = new Uint16Array(DROP.BINS);
  #ring = new Int16Array(DROP.WINDOW);
  #n = 0;
  #recent = new Uint8Array(DROP.BURST_OF);
  #k = 0;
  #open: Drop | undefined;
  #lastLong = -Infinity;
  #quiet = -Infinity;
  readonly #capped: boolean;

  /** `capped`: the frames come at the display's refresh (vsync), as in a player's browser. */
  constructor(capped = false) {
    this.#capped = capped;
  }

  /** Skips the frames from `at` on, until release(): a drop goes to the harness for its screenshot. */
  hold(at: number): void {
    this.#quiet = Infinity;
    this.quiets.push([at, Infinity]);
  }

  /**
   * The harness is done at `at`: judges again, SHOT_SETTLE_MS later when it took a screenshot. The
   * stall of a capture grows with the window (600 to 850 ms seen); a fixed delay fell short of it
   * and each drop bred the next (2026-12-23).
   */
  release(at: number, shot: boolean): void {
    const open = this.quiets.at(-1);
    if (open?.[1] === Infinity) {
      this.#quiet = open[1] = shot ? at + SHOT_SETTLE_MS : at;
    }
  }

  /** The rolling median, ms (0 before any frame). */
  median(): number {
    const n = Math.min(this.#n, DROP.WINDOW);
    if (!n) {
      return 0;
    }
    let c = 0;
    for (let b = 0; b < DROP.BINS; b++) {
      c += this.#hist[b];
      if (2 * c >= n) {
        return (b + 0.5) * DROP.BIN;
      }
    }
    return DROP.BINS * DROP.BIN;
  }

  /** Frame `i` came `dt` ms after the one before, at `at` (performance.now()), game second `t`, step `step`. Returns a drop that opens on it. */
  push(i: number, dt: number, at: number, t: number, step: number): Drop | undefined {
    if (at < this.#quiet || !(dt > 0)) {
      return undefined;
    }
    const m = this.median();
    const warm = this.#n >= DROP.WARM;
    this.#add(dt);
    if (!warm) {
      return undefined;
    }
    const over = dt > DROP.BURST_RATIO * m ? 1 : 0;
    this.#recent[this.#k++ % DROP.BURST_OF] = over;
    let overs = 0;
    for (let j = 0; j < DROP.BURST_OF; j++) {
      overs += this.#recent[j];
    }
    const kind: DropKind | undefined = this.#capped
      ? dt > DROP.CAPPED_RATIO * m
        ? 'spike'
        : undefined
      : dt > DROP.RATIO * m
        ? 'spike'
        : dt > DROP.BUDGET && m <= DROP.BUDGET
          ? 'slow'
          : over && overs >= DROP.BURST_N
            ? 'burst'
            : undefined;
    if (!kind) {
      return undefined;
    }
    const open = this.#open;
    if (open && at - this.#lastLong <= DROP.GAP_MS) {
      open.last = i;
      open.long++;
      if (dt > open.ms) {
        open.ms = dt;
        open.worst = i;
      }
      if (this.#capped && open.long >= DROP.BURST_N) {
        open.kind = 'burst';
      } else if (kind === 'spike') {
        open.kind = 'spike';
      }
      this.#lastLong = at;
      return undefined;
    }
    const d: Drop = {
      id: this.drops.length,
      kind,
      first: i,
      worst: i,
      last: i,
      at,
      t,
      step,
      ms: dt,
      median: m,
      long: 1,
    };
    this.drops.push(d);
    this.#open = d;
    this.#lastLong = at;
    return d;
  }

  #add(dt: number) {
    const b = Math.min(DROP.BINS - 1, Math.floor(dt / DROP.BIN));
    const slot = this.#n % DROP.WINDOW;
    if (this.#n >= DROP.WINDOW) {
      this.#hist[this.#ring[slot]]--;
    }
    this.#ring[slot] = b;
    this.#hist[b]++;
    this.#n++;
  }
}
