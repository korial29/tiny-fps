// A face's life: what the runner is doing (a Mood) to the weights of the face's channels
// (features.ts), eased, with blinks at irregular intervals, a gaze that follows the aim and darts
// about a little. Seeded by the player's id: the same face for everyone who sees him.
import { DASH_COOLDOWN, DASH_TICKS, SPRINT_SPEED } from '../../shared/constants/movement';
import { RUN_SPEED } from '../../shared/constants/core';
import { clamp } from '../../shared/maths/clamp';
import { rng } from '../../shared/maths/rng';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { CH, CHANNELS, TRAITS, lookIn, lookOf } from './features';

/** A face a scene plays (caves/cast/speech.ts), over whatever its mood is: its eyes stay on what it looks at. */
export interface Acted {
  /** The channels it sets (CH), and what to. */
  w: readonly (readonly number[])[];
  /** How shut its lids are: it has no blinks of its own. */
  blink: number;
  /** His head's turn over his body's, radians: up, to his right, over his left shoulder. */
  nod: readonly number[];
}

/** What a face answers to, each 0 to 1 but the gaze. */
export interface Mood {
  /** Down: a grimace, the eyes shut. */
  down: boolean;
  /** His neck broken by a glory kill (glory/): the eyes wide and still, the jaw slack, over all the rest. */
  stare?: number;
  /** Just hit: a wince, 1 at the hit. */
  hurt: number;
  /** Sprinting, climbing, hanging, on a wall. */
  effort: number;
  /** Aiming. */
  focus: number;
  /** Cutting with the katana, dashing. */
  shout: number;
  /** A capture, a foe put down. */
  grin: number;
  /** Hit, tackled or punched by a foe: it lingers once the wince is gone. */
  anger: number;
  /** The cigar in his mouth: clenched in his teeth (CH.BITE), whatever else his face does. */
  bite: boolean;
  /** Where he aims from where his head points: radians to his right, and up. */
  gx: number;
  gy: number;
  /** What a scene has it play. */
  acted?: Acted;
}

export const CALM: Mood = {
  down: false,
  hurt: 0,
  effort: 0,
  focus: 0,
  shout: 0,
  grin: 0,
  anger: 0,
  bite: false,
  gx: 0,
  gy: 0,
};

/** The expressions, each the weights of the channels it moves. */
export const POSE = {
  /**
   * At rest: a soldier in a fight, hard and focused, a little angry: the brows low and drawn
   * together, the lower lids tight, the lips pressed and the corners a hair down. No smile.
   */
  NEUTRAL: [
    [CH.BROW_DOWN, 0.9],
    [CH.SQUINT, 0.12],
    [CH.TENSE, 0.35],
    [CH.PRESS, 0.4],
    [CH.FROWN, 0.4],
    [CH.SNEER, 0.08],
  ],
  EFFORT: [
    [CH.BROW_DOWN, 0.5],
    [CH.SQUINT, 0.35],
    [CH.JAW, 0.3],
    [CH.GRIT, 0.25],
  ],
  /** Aiming: the rest's hard look, harder; one eye narrowed down the sights. */
  FOCUS: [
    [CH.BROW_DOWN, 1.1],
    [CH.SQUINT, 0.6],
    [CH.TENSE, 0.25],
    [CH.PRESS, 0.35],
    [CH.FROWN, 0.25],
    [CH.PUCKER, 0.2],
  ],
  GRIN: [
    [CH.SMILE, 1],
    [CH.SQUINT, 0.4],
    [CH.BROW_UP, 0.35],
    [CH.GRIT, 0.6],
    [CH.JAW, 0.12],
  ],
  SHOUT: [
    [CH.JAW, 1],
    [CH.BROW_DOWN, 1],
    [CH.SQUINT, 0.3],
    [CH.TENSE, 0.4],
    [CH.SNEER, 0.6],
    [CH.GRIT, 0.6],
  ],
  /**
   * Anger, the mouth shut: the brows down and drawn together, their outer ends left up (a V); the
   * upper lids up and the lower ones tight (a glare); the nose wrinkled; the lips pressed thin.
   */
  ANGER: [
    [CH.BROW_DOWN, 1.3],
    [CH.BROW_UP, 0.25],
    [CH.WIDE, 0.8],
    [CH.TENSE, 0.9],
    [CH.SNEER, 0.7],
    [CH.PRESS, 1],
    [CH.FROWN, 0.5],
    [CH.FLUSH, 1],
  ],
  /** Anger let out: the same glare, a snarl, the teeth bared and the jaw a little open. */
  RAGE: [
    [CH.BROW_DOWN, 1.3],
    [CH.BROW_UP, 0.2],
    [CH.WIDE, 0.8],
    [CH.TENSE, 0.6],
    [CH.SNEER, 1],
    [CH.GRIT, 1],
    [CH.JAW, 0.45],
    [CH.FROWN, 0.5],
    [CH.FLUSH, 1],
  ],
  WINCE: [
    [CH.BLINK, 0.85],
    [CH.SQUINT, 1],
    [CH.BROW_DOWN, 0.7],
    [CH.BROW_PAIN, 0.6],
    [CH.GRIT, 0.9],
    [CH.FROWN, 0.5],
    [CH.JAW, 0.1],
  ],
  DOWN: [
    [CH.BLINK, 1],
    [CH.SQUINT, 0.5],
    [CH.BROW_PAIN, 0.9],
    [CH.GRIT, 0.6],
    [CH.FROWN, 0.7],
    [CH.JAW, 0.3],
  ],
  STARE: [
    [CH.WIDE, 1.1],
    [CH.BROW_PAIN, 0.7],
    [CH.BROW_UP, 0.5],
    [CH.JAW, 0.55],
    [CH.FROWN, 0.3],
  ],
} satisfies Record<string, number[][]>;

/** How fast each expression comes and goes, per second, in the order they are laid over one another: the last wins. */
const LAYERS: [keyof Mood, number[][], number, number][] = [
  ['effort', POSE.EFFORT, 5, 1.6],
  ['focus', POSE.FOCUS, 9, 3],
  ['grin', POSE.GRIN, 10, 2.5],
  ['anger', POSE.ANGER, 8, 1.2],
  ['shout', POSE.SHOUT, 30, 6],
  ['hurt', POSE.WINCE, 60, 6],
  ['down', POSE.DOWN, 12, 5],
  ['stare', POSE.STARE, 40, 5],
];

/** How far the eyes turn in their sockets, radians, for the full travel of the iris. */
export const [REACH_X, REACH_Y] = [0.6, 0.4];
/** A blink: seconds shutting, shut, opening. */
const [SHUT, HELD, OPEN] = [0.06, 0.03, 0.13];
export const BLINK = SHUT + HELD + OPEN;

/** How shut a blink `t` seconds old is. */
export const blink = (t: number) =>
  t < 0 || t > BLINK
    ? 0
    : t < SHUT
      ? t / SHUT
      : t < SHUT + HELD
        ? 1
        : 1 - ((t - SHUT - HELD) / OPEN) ** 2 * (3 - (2 * (t - SHUT - HELD)) / OPEN);

/** The face's channels for an expression alone, on the face of `id` (or on the plain one). */
export const expression = (pose: number[][], id?: number): Float32Array => {
  const w = id === undefined ? new Float32Array(CHANNELS) : lookOf(id);
  for (const [ch, k] of pose) {
    w[ch] = k;
  }
  w[CH.BLINK_MID] = 4 * w[CH.BLINK] * (1 - w[CH.BLINK]);
  return w;
};

/** A pose every face holds at once, whatever its mood: the demo's shots of the expressions. */
export const HOLD: { pose?: number[][] } = {};

export interface Face {
  /** The channels' weights now (CH): what skin() takes. */
  w: Float32Array;
  /** How far each expression of LAYERS is in, 0 to 1, in their order. */
  k: number[];
  update(dt: number, mood: Mood): void;
}

export const createFace = (id: number): Face => {
  // Born at rest, not blank: a picture drawn on his first frame shows the face he wears.
  const w = expression(POSE.NEUTRAL, id);
  const k = LAYERS.map(() => 0);
  const goal = new Float32Array(TRAITS);
  // A small generator of its own: the blinks and the glances of a face are its own, and the same on every screen.
  const rand = rng((Math.imul(id + 1, 0x9e3779b1) ^ 0x5bd1e995) >>> 0);
  // Seconds to the next blink and into the running one; to the next glance, and the glance.
  let [wait, age, dart, sx, sy] = [0.5 + 3 * rand(), 1, 0.4 + 2 * rand(), 0, 0];
  let [lx, ly, t, lids] = [0, 0, 0, 0];
  return {
    w,
    k,
    update(dt, mood) {
      if (HOLD.pose) {
        w.set(expression(HOLD.pose, id));
        w[CH.BITE] = +mood.bite;
        w[CH.PRESS] *= 1 - w[CH.BITE];
        return;
      }
      t += dt;
      goal.fill(0);
      for (const [ch, v] of POSE.NEUTRAL) {
        goal[ch] = v;
      }
      LAYERS.forEach(([key, pose, up, down], i) => {
        const to = +(mood[key] ?? 0);
        k[i] += (to - k[i]) * (1 - Math.exp(-dt * (to > k[i] ? up : down)));
        if (k[i] > 0.001) {
          for (let ch = 0; ch < TRAITS; ch++) {
            goal[ch] *= 1 - k[i];
          }
          for (const [ch, v] of pose) {
            goal[ch] += v * k[i];
          }
        }
      });
      // Out of breath, the mouth opens and shuts with it.
      goal[CH.JAW] += 0.12 * k[0] * Math.max(Math.sin(t * 9), 0);
      // A blink every 2 to 6 s, now and then two in a row; fewer aiming.
      age += dt;
      wait -= mood.stare ? 0 : dt * (1 - 0.6 * k[1]);
      if (wait <= 0) {
        age = 0;
        wait = rand() < 0.15 ? 0.3 : 2 + 4 * rand();
      }
      // The gaze: on the aim as far as the eyes turn, and a glance aside now and then; a wide one blinks.
      if ((dart -= dt) <= 0) {
        dart = 0.5 + 2.4 * rand();
        const [nx, ny] = rand() < 0.3 ? [0, 0] : [0.7 * rand() - 0.35, 0.4 * rand() - 0.2];
        if (Math.abs(nx - sx) > 0.3 && age > BLINK) {
          age = 0;
        }
        [sx, sy] = [nx, ny];
      }
      const dead = mood.down || !!mood.stare;
      const { acted } = mood;
      const still = dead || acted ? 0 : 1 - 0.8 * k[1];
      const snap = 1 - Math.exp(-dt * 28);
      lx += (clamp(mood.gx / REACH_X, -1, 1) * +!dead + sx * still - lx) * snap;
      ly += (clamp(mood.gy / REACH_Y, -1, 1) * +!dead + sy * still - ly) * snap;
      // The upper lids go with the gaze, up and down.
      goal[CH.WIDE] += 0.3 * Math.max(ly, 0);
      const ease = 1 - Math.exp(-dt * 20);
      lids += (goal[CH.BLINK] - lids) * ease;
      for (let ch = 0; ch < TRAITS; ch++) {
        w[ch] += (goal[ch] - w[ch]) * ease;
      }
      for (const [ch, v] of acted?.w ?? []) {
        w[ch] = v;
      }
      // Within the travel's circle: in a corner the iris would leave the ball.
      const far = Math.max(Math.hypot(lx, ly), 1);
      w[CH.LOOK_X] = lx / far;
      w[CH.LOOK_Y] = ly / far;
      w[CH.LOOK_IN] = lookIn(w[CH.LOOK_X], w[CH.LOOK_Y]);
      // Held while the cigar is in, at once: it is there or not (a picture's first frame too).
      w[CH.BITE] = +mood.bite;
      // The bite parts the lips on the clenched teeth: not pressed together over them.
      w[CH.PRESS] *= 1 - w[CH.BITE];
      const shut = clamp(Math.max(lids, acted?.blink ?? blink(age)) + 0.3 * Math.max(-ly, 0));
      w[CH.BLINK] = shut;
      w[CH.BLINK_MID] = 4 * shut * (1 - shut);
    },
  };
};

/** Whether the player is in the burst of a dash. */
export const dashing = (p: PlayerState) => p.dash > DASH_COOLDOWN - DASH_TICKS;

/** How hard the player is working, 0 to 1: a sprint, a climb, a hang, a run along a wall, a stumble. */
export const strain = (p: PlayerState): number =>
  p.down
    ? 0
    : p.mode == MODE.CLIMB || p.mode == MODE.HANG || p.mode == MODE.WALLRUN
      ? 1
      : p.stun
        ? 0.6
        : p.mode == MODE.GROUND
          ? clamp((Math.hypot(p.vx, p.vz) - RUN_SPEED - 0.5) / (SPRINT_SPEED - RUN_SPEED - 1))
          : 0;

/**
 * Whether `p` just put a foe down: his hit counter went on from `was` in the frame one of the
 * `others` went down (the snapshot says no more).
 */
export const felled = (
  was: Pick<PlayerState, 'hits'>,
  p: PlayerState,
  before: (id: number) => Pick<PlayerState, 'down'> | undefined,
  others: PlayerState[],
): boolean =>
  p.hits != was.hits &&
  others.some(o => o.id != p.id && o.down > 0 && before(o.id) && !before(o.id)!.down);
