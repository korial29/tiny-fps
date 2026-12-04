import type { Voice } from '../synth';

/** Links of the chain ticking on each other, `n` of them from `at` seconds on, `gap` apart and fading. */
const links = (n: number, at: number, gap: number, vol: number): Voice[] =>
  Array.from({ length: n }, (_, i): Voice => {
    // An uneven beat and pitch, the same every time.
    const late = at + gap * (i + 0.35 * Math.sin(i * 2.4));
    return [
      2,
      2500 + 900 * Math.sin(i * 1.9),
      -0.5,
      0.001,
      0.002,
      0.035,
      0.1,
      1,
      0,
      1,
      vol * (1 - (0.6 * i) / n),
      late,
    ];
  });

/** LAYERS from NINJA_WHIRL on: the ninja's kusarigama, its chain thrown (NINJA_CHAIN) apart. */
export const KUSARIGAMA: Voice[][] = [
  // NINJA_WHIRL: the weight swung round: two whooshes, the second quicker and higher, the links
  // straining.
  [
    [3, 1500, 1.5, 0.05, 0.01, 0.07, 0, 0.25, 0, 1, 1.1],
    [3, 2300, 1.5, 0.04, 0.01, 0.06, 0, 0.3, 0, 1, 1.4, 0.13],
    ...links(4, 0.02, 0.05, 0.06),
  ],
  // NINJA_HOOK: the weight wraps round a body: a dull blow, steel on steel, the chain snapping taut.
  [
    [2, 150, -1.5, 0.001, 0.01, 0.1, 0, 1, 0, 1, 0.6],
    [3, 2600, -1, 0.001, 0, 0.04, 0, 0.4, 0, 1, 0.5],
    [2, 1750, -0.15, 0.001, 0.005, 0.22, 0.04, 1, 0, 1, 0.16, 0.02],
    ...links(5, 0.03, 0.022, 0.16),
  ],
  // NINJA_RATTLE: the chain reeled in over the fist: its links clicking by, a soft rub of metal.
  [[3, 5200, -0.4, 0.04, 0.25, 0.2, 0.2, 0.5, 0, 1, 0.12], ...links(14, 0.01, 0.032, 0.22)],
  // NINJA_REAP: the sickle's two turns of a sweep (whirl.ts): a broad whoosh each time it passes
  // before him, the links straining.
  [
    [3, 1200, 1.3, 0.1, 0.02, 0.12, 0, 0.25, 0, 1, 1.5],
    [2, 3400, -0.5, 0.05, 0.02, 0.12, 0, 1, 0, 1, 0.05, 0.06],
    [3, 1300, 1.3, 0.1, 0.02, 0.12, 0, 0.25, 0, 1, 1.4, 0.4],
    ...links(5, 0.05, 0.05, 0.06),
  ],
];
