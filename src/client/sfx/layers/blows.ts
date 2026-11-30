import type { Voice } from '../synth';

/** LAYERS from WADE on: the water, the melee blows, the power-ups, the cannon's shock and the disc's blades. */
export const BLOWS: Voice[][] = [
  // HUNTER_GROWL: a deep roar rolling under a rasp: two saws an octave and a fifth apart sliding
  // down with a wide vibrato, a breath of low noise, and a guttural tail.
  [
    [1, 72, -0.35, 0.08, 0.45, 0.35, 0.5, 0.14, 0, 1, 0.5],
    [1, 108, -0.4, 0.08, 0.4, 0.35, 0.6, 0.12, 0, 1, 0.3],
    [1, 144, -0.3, 0.06, 0.35, 0.3, 0.4, 0.1, 0, 1, 0.22],
    [3, 900, -0.6, 0.06, 0.4, 0.4, 0, 0.1, 0, 1, 0.32],
    [1, 58, -0.8, 0.02, 0.06, 0.26, 0.7, 0.12, 0, 1, 0.35, 0.6],
  ],
  // WADE: the splash, its spray and a bubble sliding up.
  [
    [3, 6000, -1.5, 0.003, 0.01, 0.2, 0, 0.3, 0, 1, 0.8],
    [3, 9000, 0, 0.002, 0, 0.1, 0.3, 0.6, 0, 1, 0.4, 0.01],
    [2, 380, 1.8, 0.002, 0, 0.08, 0, 1, 0, 1, 0.25, 0.03],
  ],
  // SWIM: a wash of water and a rustle over it, both swelling and ebbing.
  [
    [3, 5000, 0, 0.001, 2.1, 0.001, 0.7, 0.16, 0, 1, 0.6],
    [3, 2200, 0, 0.001, 2.1, 0.001, 0.4, 0.08, 0, 1, 0.7],
  ],
  // SLICE: the blade's bite, a sharp hiss falling fast, a meaty thump under it and the blade's
  // electric crackle, a buzzing square trilled by the arpeggio.
  [
    [3, 7000, -5, 0.001, 0.015, 0.11, 0, 0.55, 0, 1, 0.75],
    [3, 2600, -3, 0.002, 0.03, 0.14, 0, 0.3, 0, 1, 0.55, 0.01],
    [2, 120, -3, 0.001, 0.02, 0.12, 0, 1, 0, 1, 0.7],
    [0, 180, 0, 0.001, 0.06, 0.14, 0.3, 0.35, 0.012, 1.6, 0.22, 0.01],
  ],
  // REND: the claws through flesh, three tears in a row, each lower, and a dull thump.
  [
    [3, 5200, -6, 0.001, 0.01, 0.07, 0, 0.5, 0, 1, 0.6],
    [3, 4400, -6, 0.001, 0.01, 0.07, 0, 0.45, 0, 1, 0.55, 0.035],
    [3, 3600, -6, 0.001, 0.01, 0.08, 0, 0.4, 0, 1, 0.5, 0.07],
    [2, 105, -2.5, 0.001, 0.02, 0.1, 0, 1, 0, 1, 0.6],
  ],
  // KILL: the blow that drops him, a deep boom sliding down, a low noise swell and a metallic ring.
  [
    [2, 70, -1.2, 0.001, 0.05, 0.5, 0, 1, 0, 1, 0.85],
    [3, 900, -1, 0.002, 0.05, 0.35, 0, 0.15, 0, 1, 0.5],
    [2, 1250, 0, 0.002, 0, 0.6, 0.05, 1, 0, 1, 0.14, 0.02],
    [2, 1930, 0, 0.002, 0, 0.45, 0.05, 1, 0, 1, 0.1, 0.02],
  ],
  // SEVER: a wet crunch, a crackle of noise falling, a hard low knock and a squelch after it.
  [
    [3, 1800, -4, 0.001, 0.02, 0.16, 0.6, 0.35, 0, 1, 0.7],
    [2, 150, -4, 0.001, 0.01, 0.09, 0, 1, 0, 1, 0.65],
    [3, 700, 2, 0.004, 0.03, 0.12, 0.4, 0.2, 0, 1, 0.45, 0.06],
  ],
  // FURY: a low saw throbbing as it slides up, its fifth in a square, a sub under them, and two
  // inharmonic partials ringing over it like struck metal.
  [
    [1, 55, 0.7, 0.003, 0.08, 0.38, 0.25, 0.12, 0, 1, 0.75],
    [0, 82.5, 0.7, 0.003, 0.08, 0.34, 0.25, 0.07, 0, 1, 0.35],
    [2, 42, 0.3, 0.002, 0.06, 0.3, 0, 1, 0, 1, 0.8],
    [2, 1320, -0.4, 0.001, 0, 0.4, 0.06, 1, 0, 1, 0.12, 0.01],
    [2, 2087, -0.4, 0.001, 0, 0.3, 0.06, 1, 0, 1, 0.08, 0.01],
  ],
  // FURY_TAKE: a saw growling up two octaves, its minor third and fifth in squares over it, all
  // throbbing; a sub; at the top a strike of noise and a ring.
  [
    [1, 55, 2.5, 0.2, 0.25, 0.4, 0.3, 0.1, 0, 1, 0.7],
    [0, 65.4, 2.5, 0.2, 0.25, 0.38, 0.3, 0.06, 0, 1, 0.3],
    [0, 82.5, 2.5, 0.2, 0.25, 0.38, 0.3, 0.06, 0, 1, 0.3],
    [2, 40, 1.2, 0.05, 0.4, 0.4, 0, 1, 0, 1, 0.7],
    [3, 3000, -2, 0.002, 0.03, 0.35, 0, 0.3, 0, 1, 0.5, 0.45],
    [2, 1760, -0.2, 0.002, 0.05, 0.4, 0.05, 1, 0, 1, 0.14, 0.45],
  ],
  // PLATE_TAKE: a clang of struck plate (inharmonic partials over a thump), then a bright major
  // chord rising out of it, and a high shimmer.
  [
    [2, 90, -1.5, 0.001, 0.03, 0.3, 0, 1, 0, 1, 0.8],
    [2, 523, 0, 0.001, 0, 0.7, 0.02, 1, 0, 1, 0.25],
    [2, 1397, 0, 0.001, 0, 0.5, 0.02, 1, 0, 1, 0.15],
    [1, 220, 0.6, 0.08, 0.25, 0.45, 0.05, 0.12, 0, 1, 0.4, 0.12],
    [1, 277, 0.6, 0.08, 0.25, 0.45, 0.05, 0.12, 0, 1, 0.3, 0.12],
    [1, 330, 0.6, 0.08, 0.25, 0.45, 0.05, 0.12, 0, 1, 0.3, 0.12],
    [3, 9000, 0, 0.15, 0.2, 0.4, 0.4, 0.5, 0, 1, 0.12, 0.15],
  ],
  // HUNTER_SHOCK: a bright electric crack, a zap falling four octaves, a thunderclap's boom diving
  // from 50 Hz, a sizzle of arcing and a rumble of thunder rolling off.
  [
    [3, 8000, 0, 0.001, 0, 0.05, 0, 0.6, 0, 1, 0.7],
    [1, 2400, -4, 0.001, 0.02, 0.12, 0.3, 0.5, 0, 1, 0.25],
    [2, 50, -1, 0.001, 0.05, 0.6, 0, 1, 0, 1, 1, 0.005],
    [3, 6000, 0, 0.01, 0.2, 0.25, 0.5, 0.4, 0, 1, 0.15, 0.02],
    [3, 500, -0.5, 0.01, 0.1, 0.8, 0, 0.06, 0, 1, 0.55, 0.03],
  ],
  // HUNTER_DISC_OPEN, timed on the disc taken off the belt and unfolding (the user, 2026-11-30).
  // As the hand has it (DISC_DRAW.grab, 0.12 s): the clip let go, a dry snap over a dull knock
  // and a rub of leather. Once the arm is up (DISC_OPEN: from 0.4 s, over 0.24 s): the catch, a
  // bright hiss of steel rising as the blades slice out with a whine under it and a ratchet's
  // tooth for each of the six, then the lock: a hard clack over a low thunk of the hub, and three
  // inharmonic partials ringing off the blades.
  [
    [0, 1500, -1.5, 0.001, 0, 0.016, 0, 0.35, 0, 1, 0.32, 0.12],
    [2, 170, -1.5, 0.001, 0.008, 0.07, 0, 1, 0, 1, 0.45, 0.12],
    [3, 1400, -1, 0.004, 0.03, 0.06, 0, 0.15, 0, 1, 0.3, 0.125],
    [0, 2400, 0, 0.001, 0, 0.012, 0, 0.4, 0, 1, 0.22, 0.385],
    [3, 7000, 2, 0.004, 0.19, 0.06, 0, 0.6, 0, 1, 0.5, 0.4],
    [1, 1800, 2.6, 0.004, 0.2, 0.03, 0.05, 0.3, 0, 1, 0.16, 0.4],
    ...[0.42, 0.455, 0.49, 0.525, 0.56, 0.595].map((late, i): Voice => [
      0,
      2000 + 180 * i,
      0,
      0.001,
      0,
      0.01,
      0,
      0.4,
      0,
      1,
      0.2,
      late,
    ]),
    [0, 3100, -2, 0.001, 0, 0.018, 0, 0.55, 0, 1, 0.5, 0.635],
    [2, 140, -2, 0.001, 0.01, 0.1, 0, 1, 0, 1, 0.55, 0.635],
    [2, 4300, -0.1, 0.001, 0, 0.32, 0.01, 1, 0, 1, 0.24, 0.635],
    [2, 6450, -0.1, 0.001, 0, 0.24, 0.01, 1, 0, 1, 0.14, 0.635],
    [2, 8900, -0.1, 0.001, 0, 0.16, 0.01, 1, 0, 1, 0.07, 0.635],
  ],
];
