// Kazehime's motion in numbers (docs/KAZEHIME.md "Her acts in motion"): how she holds her arms, how fast each part
// of her follows, how her cloth and her hair fly. Degrees, metres, seconds.
import type { Key } from './stance';

/**
 * Her right arm's holds: shoulder, elbow, wrist, fan, about x, y and z each; the left's are the same in a mirror.
 * Solved within her ranges from where the hand is and the way the fan points (metres from her feet, hanging).
 */
export const HOLDS = {
  /** As she was made: the fan beside her, before the hip. */
  REST: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  /** The fan up before the shoulder; before the lower half of her face; across her breast. */
  GUARD: [10, 11, -1, 35, 18, 18, -17, -3, 0, -25, -8, 4],
  VEIL: [21, 17, 74, 42, 37, 8, -31, -11, -2, -37, -10, -2],
  WARD: [13, 11, 24, 37, 45, 18, -28, -7, 10, -35, -9, 14],
  /** Out to the side and low; straight out, the fan flat; up and out. */
  LOW: [-18, 0, 17, -30, -29, -18, -39, -4, -26, -36, -4, -33],
  WIDE: [10, -18, 55, -6, -23, -18, -24, 2, -32, -24, 6, -40],
  HIGH: [-26, 9, 87, 19, -39, -18, -7, 7, -37, -13, 6, -39],
  /** Across her to the other side, the fan flat; the same, low before the hip. */
  ACROSS: [75, 37, -13, -20, 64, -18, -35, 20, -12, -37, 26, -33],
  COILED: [42, 37, -15, -39, 27, -18, -34, 15, -27, -37, 28, -51],
  /** Over her head, the fan straight up; its blow, down before her. */
  OVER: [110, 26, 70, 43, -41, -18, -7, -9, -39, -19, 23, -55],
  CHOP: [33, 28, 3, -20, -8, -18, -19, 8, -33, -23, 12, -40],
  /** Cocked at the other shoulder; the flick out of it. */
  COCKED: [38, 37, 87, 30, 31, -1, -27, -8, -6, -37, -10, -5],
  FLICK: [-4, 37, 62, 1, -1, -18, -35, -10, -25, -34, -9, -31],
  /** The fan as a spear ahead; as a wall of wind pushed ahead; drawn back over the shoulder; trailed behind. */
  AHEAD: [42, 34, 59, -29, 1, -16, -34, 2, -23, -37, 5, -33],
  PUSH: [31, 26, 29, 5, -3, -9, -16, -8, 1, -15, -9, 2],
  DRAWN: [2, -35, 40, 59, -19, -18, -23, -7, -11, -28, -7, -12],
  TRAIL: [-4, -50, -16, 29, -37, -18, -5, 5, -24, -3, 5, -23],
  /** Hanging; leaning on the fan before her; bowed over it on the floor. */
  HANG: [12, -45, -11, -51, -41, -16, -23, 23, -44, -10, 11, -31],
  PLANT: [2, 29, 19, -7, 7, -18, -21, 7, -64, -15, -2, -55],
  /** Beside her on the floor as she sits on her heels, the fan flat. */
  HEEL: [-2, 14, -2, -40, -17, -1, -16, -3, -9, -19, -2, -11],
  BOWED: [40, 0, 20, -30, 0, 0, 0, 0, 0, 0, 0, 0],
} as const satisfies Record<string, readonly number[]>;

type Rate = readonly [stiff: number, damping: number];
/** How each part follows: her trunk leads, the head after it, an arm from the shoulder to the fan, each past its mark a little. */
const rate = (k: Key): Rate => {
  const joint = 'sewf'.indexOf(k[1]);
  return k === 'laid'
    ? [8, 0.9]
    : k === 'or' || k === 'ol'
      ? [13, 0.55]
      : k[0] === 'p'
        ? [8.5, 0.72]
        : k[0] === 'c'
          ? [7.4, 0.66]
          : k[0] === 'n' || k[0] === 'h'
            ? [k[0] === 'n' ? 7.6 : 5.2, 0.68]
            : k[0] === 'g'
              ? [11, 0.7]
              : // An arm: the left a little later than the right.
                [
                  [11, 7.9, 6.8, 5][joint] * (k[0] === 'l' ? 0.93 : 1),
                  [0.74, 0.66, 0.58, 0.46][joint],
                ];
};
export const rates = (keys: readonly Key[]): Record<Key, Rate> =>
  Object.fromEntries(keys.map(k => [k, rate(k)])) as Record<Key, Rate>;

/** What she does between two attacks: `every` seconds a figure of her dance, reached in `turn` seconds; in the eye, in jerks. */
export const DANCE = { every: 4.4, turn: 2.3, eye: { every: 2.1, turn: 0.55 } } as const;
/** A figure goes through her: how late her head, her left arm and her hands take it, seconds. */
export const LATE = { head: 0.22, left: 0.38, hands: 0.16 } as const;
/** She hangs in the air: how far she rises and falls, drifts aside, metres. */
export const HOVER = { up: 0.085, aside: 0.06 } as const;
/** Flying, she leans: degrees for each m/s ahead and aside, at most. */
export const LEAN = { ahead: 2.6, aside: 2.2, most: 15 } as const;
/** A hit throws her by that share of BUFFET (blows.ts) for each point lost, `most` at once, `every` seconds at least. */
export const STRUCK = { by: 0.14, least: 0.65, most: 1.8, every: 0.16 } as const;

/**
 * The cloth and the hair (drape.ts), by chain: the pull back to its shape (1/s²), its damping (1/s), how the wind takes
 * it (1/s), how much of its shape stays upright when she leans, how loose each joint is than the one before.
 */
export interface Drape {
  k: number;
  d: number;
  air: number;
  up: number;
  loose: number;
}
export const DRAPES = {
  under: { k: 46, d: 5, air: 1.5, up: 0.45, loose: 0.8 },
  panels: { k: 32, d: 4.6, air: 2.1, up: 0.65, loose: 0.76 },
  sleeves: { k: 27, d: 2.9, air: 2.2, up: 0.85, loose: 0.74 },
  hair: { k: 20, d: 2.5, air: 1.9, up: 0.7, loose: 0.8 },
  locks: { k: 30, d: 3.2, air: 1.7, up: 0.75, loose: 0.8 },
  ribbons: { k: 15, d: 2, air: 2, up: 0.8, loose: 0.82 },
} as const satisfies Record<string, Drape>;
/** Its weight, m/s², on the floor: what does not lie on her falls. */
export const WEIGHT = 7;
/** The air never rests: m/s, and the share of the wind that gusts and eddies in it; how much more her robe stirs; seconds a wave takes from a joint to the next. */
export const EDDY = { robe: 1.4, still: 1, share: 0.24, most: 3, lag: 0.17 } as const;
/** The wind she stands in, m/s: the gust told, then blown; round her in the eye. */
export const WIND = { told: 2.4, blown: 9.5, eye: 2.2 } as const;

/** What the cloth and the hair stay out of: her trunk and her legs, metres round their middle. */
export const GIRTH = { chest: 0.2, hips: 0.24, knees: 0.31, hem: 0.36 } as const;
/** The circle's band no cloth goes through, from its middle; how far before it the cloth stops. */
export const BAND = { from: 0.7, to: 1.52, off: 0.08 } as const;
/** How high over the floor a fan's end rests. */
export const FLAT = 0.05;
/** How high over the floor the cloth lies, and the circle's middle hangs at least. */
export const [LIES, RING_UP] = [0.03, 1.5];

/** The circle turns, degrees a second: at rest, in the eye, spent on the floor; the wind in it the other way, that much faster. */
export const TURNS = { calm: 13, eye: 31, down: 2, gusts: -1.7 } as const;
/** How the circle follows her: it floats after her. */
/** Her arms push it back to that far behind them, metres. */
export const GIVES = 0.16;
export const RING = { stiff: 4.6, damping: 0.55, tilt: 3.6 } as const;
