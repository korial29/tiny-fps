// The numbers of the scene `ceiling` (docs/CAVES.md "Scenes"): the brood over the rock of the crystals' hall, seconds from its
// start, metres. They come from the far end toward him, no two at one pace, and leave by the sides toward the flues the
// ambush drops them from (places.ts).
import type { Key } from './track';

/** One of the brood: its way [t, x, z], and where it stands still, how it looks about [t, yaw, pitch], from the scene's camera or not. */
export interface Crosser {
  id: number;
  way: readonly Key[];
  /** From when to when it holds still, its head on the camera. */
  stops?: [from: number, to: number];
  look?: readonly Key[];
}

export const BROOD: readonly Crosser[] = [
  {
    // The first, at a run, across the whole view and out on the left.
    id: -21,
    way: [
      // Already at a run as the view opens.
      [-0.4, 26.2, -45.8],
      [0, 24.6, -46],
      [0.45, 22.6, -46.3],
      [1, 19, -47.3],
      [1.35, 17, -47.9],
      [1.7, 14.2, -48.6],
      [2.15, 10.9, -49.5],
      [2.6, 7.4, -49.8],
    ],
  },
  {
    // The big slow one: right over the camera.
    id: -22,
    way: [
      [-0.6, 18.2, -45.4],
      [0, 17.2, -45.9],
      [0.8, 15.6, -46.5],
      [1.3, 14.4, -46.7],
      [1.6, 13.9, -46.7],
      [2.4, 11.6, -46.6],
      [3.2, 9.1, -46.9],
      [3.7, 7.7, -47.2],
      [4.5, 4.9, -47.3],
    ],
  },
  {
    // It stops short, turns its head to the camera, tilts it, and goes on to the right.
    id: -23,
    way: [
      [-0.3, 27.2, -46.6],
      [0.5, 24.6, -47.6],
      [1.2, 21.6, -48.4],
      [1.75, 18.8, -48],
      [2.2, 16.4, -46.5],
      [2.55, 14.5, -45.7],
      [2.75, 14.1, -45.5],
      [4.15, 14.05, -45.45],
      [4.5, 13.75, -44.75],
      [4.85, 13.3, -42.4],
      [5.4, 12.9, -38.5],
    ],
    stops: [2.75, 4.15],
    look: [
      [2.75, 2.2, 0],
      [2.9, 1.75, -0.12],
      [3.1, 1.24, -0.3],
      [3.2, 1.3, -0.33],
      [3.6, 1.34, -0.22],
      [3.8, 1.2, -0.34],
      [3.95, 1.36, -0.28],
      [4.15, 1.85, -0.08],
    ],
  },
  {
    // From behind the pillar, by fits and starts, out on the left.
    id: -24,
    way: [
      [1.6, 18.6, -40.4],
      [2.1, 18, -42.4],
      [2.45, 17.7, -43.5],
      [2.8, 17.6, -43.8],
      [3.2, 17, -46],
      [3.55, 15.6, -48],
      [3.8, 15.1, -48.5],
      [4.15, 13, -49.3],
      [4.7, 9.6, -50.2],
    ],
  },
  {
    // Far off behind them, the other way.
    id: -25,
    way: [
      [-0.4, 27.6, -49],
      [0.2, 27, -48.4],
      [1.1, 25.4, -47.6],
      [1.7, 24.9, -46.9],
      [2.6, 24.4, -45],
      [3.3, 24.2, -44],
      [4.3, 24.3, -41.6],
      [5.8, 25.4, -38.6],
    ],
  },
];

/** Half the time over which its heading is taken, seconds, so that it leans into a turn. */
export const HEADING = 0.12;
/** Its height under the roof is worked out so many times a second when the scene is made; over so many of those each side the roof's steps are evened. */
export const [SAMPLES, EVEN] = [30, 2];

/** The camera: [t, x, y, z, yaw, pitch, fov over the page's]. A slow push up toward the roof, late after what it follows. */
export const CAMERA: readonly Key[] = [
  [0, 8.7, 17.1, -47.5, -1.55, 0.3, -2],
  [1.5, 9.2, 17.5, -47.3, -1.42, 0.36, -4],
  [2.7, 9.9, 18, -46.9, -1.66, 0.5, -8],
  [3.55, 10.1, 18.4, -46.7, -1.86, 0.62, -26],
  [4.05, 10.15, 18.45, -46.7, -1.9, 0.62, -30],
  [5, 10.3, 18.3, -46.8, -1.8, 0.5, -20],
];
/**
 * Its breath: waves whose periods (seconds) never fall together, each with its share; and how far they take it, metres, and turn it,
 * radians. Then the jolt of the body going over it: when, how long, how much.
 */
export const BREATH = [
  [3.7, 1],
  [2.3, 0.55],
  [1.37, 0.28],
  [0.83, 0.1],
];
export const SWAY = { at: 0.07, turn: 0.012, roll: 0.016 };
export const PASS = { at: 2.85, for: 0.5, turn: 0.012 };
