// A runner held up by one of Kazehime's updrafts (borne.ts): radians, metres, seconds.

/** How fast the wind takes him, and lets him go, 1/s. */
export const TAKES = { on: 3.2, off: 7 } as const;
/** The hang between two kicks, as a row of moves.ts: the hips' rise, lean, roll, thigh and knee left then right, arms, their spread, the hips' z and x. */
export const HANG = [0, 0.16, 0, 0.62, 0.95, 0.12, 0.62, 0.35, 0.95, -0.2, 0.75, 0.5, 0, 0];
/** How far each wanders, and how many times a second: none a multiple of another, the right leg quicker than the left. */
export const WANDER: readonly (readonly [number, number])[] = [
  ...([
    [0.05, 0.43],
    [0.26, 0.67],
    [0.4, 0.53],
    [0.42, 0.61],
    [0.5, 0.71],
  ] as const),
  ...([
    [0.38, 0.73],
    [0.42, 0.83],
    [0.45, 0.47],
    [0.4, 0.59],
  ] as const),
  ...([
    [0.5, 0.53],
    [0.4, 0.67],
    [0.28, 0.41],
    [0.05, 0.31],
    [0.06, 0.39],
  ] as const),
];
/** How much of the hang his arms take: what they hold keeps them near; none of it with a blade, which the guard places. */
export const ARMS = 0.45;
/** How much of the trunk's turning is left with a blade in hand: his arms reach for its grip. */
export const BLADE = 0.35;
/** The turn of his chest against his hips, of his ankles and his toes. */
export const TURNS = {
  ...{ chest: [0.26, 0.79], hips: [0.24, 0.62] },
  ...{ foot: [0.34, 0.77], toe: [0.22, 0.69] },
} as const;
