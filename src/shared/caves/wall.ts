// The wall of eggs across the nest's way out (the user, 2026-12-29: "for the passage where we are stuck, rather put a wall
// of eggs to destroy, the way is behind it. When the eggs are destroyed, no enemy is left in the room"): where each stands,
// for the room's boxes and the page's drawing (client/caves/eggs/). The rules: room/caves/eggs.ts.
import type { Weak } from '../infiltration/types';
import { PART } from './types';
import type { EggWall, Vec3 } from './types';

/** An egg: the middle of its foot, the way it leans (made one long), its height. */
export interface Egg {
  at: Vec3;
  lean: Vec3;
  h: number;
}

/**
 * Six in the throat, 2 m wide and 2.5 m high: two at its foot, one before them, two over them held to the rock and one
 * under its roof. All turn their mouths to the room, so that their glow is seen from its far end.
 */
export const WALL_EGGS: readonly Egg[] = [
  { at: [-16.3, 17, 3.2], lean: [0.32, 1, -0.12], h: 1.28 },
  { at: [-16.25, 17, 4.38], lean: [0.38, 1, 0.1], h: 1.2 },
  { at: [-15.6, 17, 3.78], lean: [0.3, 1, -0.04], h: 0.95 },
  { at: [-16.65, 18.05, 3.18], lean: [0.95, 1, -0.2], h: 1.12 },
  { at: [-16.6, 18, 4.34], lean: [0.85, 1, 0.12], h: 1.16 },
  { at: [-16.7, 18.75, 3.78], lean: [1.5, 1, 0.05], h: 0.95 },
];

/** The outline of an egg `1` high: how far up its lean, how wide there. */
export const OUTLINE: readonly (readonly [up: number, r: number])[] = [
  [-0.06, 0.5],
  [0.04, 0.4],
  [0.2, 0.41],
  [0.42, 0.44],
  [0.66, 0.37],
  [0.86, 0.22],
  [0.95, 0.13],
];
/** Of its width, what its box keeps: a shot at its rounded edge still meets it, one past its corner mostly not. */
const FULL = 0.85;

/** The box an egg fills. */
const boxOf = ({ at, lean, h }: Egg): Weak => {
  const l = Math.sqrt(lean[0] ** 2 + lean[1] ** 2 + lean[2] ** 2);
  const end = (k: number, way: 1 | -1) => {
    const all = OUTLINE.slice(1).map(
      ([up, r]) => at[k] + h * ((up * lean[k]) / l + way * r * FULL),
    );
    return Math.round(100 * (way > 0 ? Math.max(...all) : Math.min(...all))) / 100;
  };
  const min = [0, 1, 2].map(k => end(k, -1)) as Vec3;
  const max = [0, 1, 2].map(k => end(k, 1)) as Vec3;
  return { kind: 'egg', min: [min[0], Math.max(min[1], at[1]), min[2]], max };
};

export const NEST_WALL: EggWall = {
  part: PART.NEST,
  // The throat itself, 2 m wide.
  gate: { min: [-17.1, 17, 2.6], max: [-16.4, 19.8, 5.4] },
  eggs: WALL_EGGS.map(boxOf),
};
