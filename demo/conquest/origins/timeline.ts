// Where everything of the pick stands `t` seconds after it: pure, so it plays both ways.
import { PLACE, STEPS } from './data';
import { smooth } from './noise';

export interface Pose {
  /** The centre, in shares of the frame's width and height. */
  x: number;
  y: number;
  /** In shares of the frame's height. */
  size: number;
  /** Radians. */
  spin: number;
  alpha: number;
}

export interface Shot {
  emblems: Pose[];
  /** The draperies behind the emblems. */
  drapes: number;
  /** 0 on the choice, 1 with the world in place. */
  climb: number;
  /** 0 to 1: the two lines opened. */
  tie: number;
  name: number;
}

const step = (k: keyof typeof STEPS, t: number) => smooth(STEPS[k][0], STEPS[k][1], t);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The choice's three columns. */
export const columnX = (i: number): number => (i * 2 + 1) / 6;

/** The shot at `t` with emblem `picked` of three; `picked` -1 is the choice itself. */
export const shotAt = (t: number, picked: number): Shot => {
  const on = picked < 0 ? 0 : t;
  const slide = step('slide', on);
  const away = step('away', on);
  return {
    emblems: [0, 1, 2].map(i => {
      const x = columnX(i);
      const { y, size } = PLACE.row;
      if (i == picked) {
        const to = PLACE.emblem;
        return {
          x: mix(x, to.x, slide),
          y: mix(y, to.y, slide),
          size: mix(size, to.size, slide),
          spin: 0,
          alpha: 1,
        };
      }
      // Each spins its own way and its own amount, drifting off as it goes out.
      const way = i < picked ? 1 : -1;
      return {
        x: x + 0.05 * way * away,
        y: y + (0.08 + 0.03 * i) * away,
        size: size * (1 - 0.18 * away),
        spin: way * (1.15 + 0.25 * i) * away * away,
        alpha: 1 - away,
      };
    }),
    drapes: 1 - away,
    climb: step('climb', on),
    tie: step('tie', on),
    name: step('name', on),
  };
};
