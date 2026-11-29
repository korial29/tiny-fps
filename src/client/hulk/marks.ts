// The wreck's tail pieces as data: the hull number's figures, an engine's bell, the fins' outlines.
import { dress, smooth } from '../mesh';

/** The seven segments of a figure in a cell 1 by 2 (x0, y0, x1, y1), and the hull number's figures as bits of them. */
export const SEG = [
  [0, 1.75, 1, 2],
  [0.75, 1, 1, 2],
  [0.75, 0, 1, 1],
  [0, 0, 1, 0.25],
  [0, 0, 0.25, 1],
  [0, 1, 0.25, 2],
  [0, 0.875, 1, 1.125],
];
export const NUMBER = [63, 102, 91, 7];

/** An engine bell, its throat at the origin, 1.8 m long and 1.7 m at the lip, dark inside. */
export const BELL = dress(
  smooth(
    [
      [0, -0.1],
      [0.7, -0.1],
      [1, 0.6],
      [1.5, 1.4],
      [1.7, 1.8],
      [1.5, 1.72],
      [0.6, 0.3],
      [0, 0.3],
    ],
    14,
  ),
  [0.15, 0.14, 0.14],
);

/** A fin's outline, chord by height from its root's trailing end; and the one that snapped half way up. */
export const FIN = [
  [0, 0],
  [11, 0],
  [12.5, 1.2],
  [10.5, 8.5],
  [9.2, 10],
  [6.4, 10],
  [5.2, 8.8],
];
export const SNAPPED = [
  ...FIN.slice(0, 3),
  [11.6, 4.4],
  [10.2, 3.5],
  [9, 5.2],
  [7.4, 4],
  [5.9, 5.6],
  [3.3, 5.5],
];
